import mongoose from "mongoose";
import type { Request, Response } from "express";
import { logActivity } from "../lib/activity";
import { inngest } from "../inngest/client";
import { clerkClient } from "../lib/auth";

export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    // to use current user, we need a middleware
    const currentUser = (req as any).user; // Assuming you have a middleware that attaches the user to the request object

    // Check permissions: A user can view their own profile,
    // or Admins/Medical staff can view patient profiles.
    if (currentUser.id !== id && currentUser.role === "patient") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const queryId =
      id?.length === 24 ? new mongoose.Types.ObjectId(id as string) : id;
    const collection = mongoose.connection.collection("user");
    const user = await collection.findOne(
      { _id: queryId as mongoose.Types.ObjectId },
      { projection: { password: 0 } },
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, email, role, password, ...customFields } = req.body; // Add fields you want to update

    const queryId =
      id?.length === 24 ? new mongoose.Types.ObjectId(id as string) : id;
    const collection = mongoose.connection.collection("user");

    const existingUser = await collection.findOne({
      _id: queryId as mongoose.Types.ObjectId,
    });
    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const updatePayload = {
      name,
      email,
      role,
      ...customFields,
    };

    // Remove undefined/null keys
    Object.keys(updatePayload).forEach(
      (key) =>
        (updatePayload[key] === undefined || updatePayload[key] === null) &&
        delete updatePayload[key],
    );

    // Update user
    const result = await collection.updateOne(
      { _id: new mongoose.Types.ObjectId(id as string) }, // Convert string ID to ObjectId
      { $set: updatePayload },
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    // Sync role change to Clerk metadata when linked
    if (role && existingUser.clerkId) {
      await clerkClient.users
        .updateUserMetadata(existingUser.clerkId, {
          publicMetadata: { role },
        })
        .catch(() => {});
    }
    // socket notification
    const io = req.app.get("io");
    if (io && result.modifiedCount > 0) {
      io.emit("notify_user_updated");
    }

    // activity log
    await logActivity(
      (req as any).user.id, // you can also use name but id is more reliable
      "Updated User",
      `User updated: ${id}`,
    );
    res.json({
      message: "User updated successfully",
      updatedUser: result,
    });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const fetchAllUsers = async (req: Request, res: Response) => {
  try {
    //  Pagination Params (Default: Page 1, Limit 10)
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string) || 10);
    const skip = (page - 1) * limit;
    const filter: any = {};
    const role = req.query.role as string;

    // Only add role to filter if it exists and isn't empty/all
    if (role && role !== "all" && role !== "") {
      filter.role = role;
    }

    // collection instance
    const collection = mongoose.connection.collection("user");
    // total count for pagination
    const totalUsers = await collection.countDocuments(filter);
    const users = await collection
      .find(
        filter, // 👈 Just pass the filter directly now
        {
          projection: {
            password: 0,
            headers: 0,
            emailVerified: 0,
          },
        },
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    res.json({
      res: users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalData: totalUsers,
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Server error" });
  }
};

//admit
export const admitPatient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { admissionReason } = req.body;

    // trigger inngest
    await inngest.send({
      name: "patient/admitted",
      data: { patientId: id, admissionReason },
    });
    // log who did these
    await logActivity(
      (req as any).user.id,
      "Admitted Patient",
      `Admitted patient ${id}`,
    );
    // when you don't want your api routes or functions to load forever make sure to finish with a response, otherwise the client will keep waiting for a response until it times out
    res.json({ message: "Patient admission requested successfully" });
  } catch (error) {
    console.error("Error admitting patient:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Create user in Clerk + MongoDB (Admin / Medical Staff)
export const createUser = async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      password,
      role = "patient",
      status,
      specialization,
      department,
      age,
      gender,
      bloodgroup,
      medicalHistory,
    } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const nameParts = String(name).trim().split(/\s+/);
    const firstName = nameParts[0] || name;
    const lastName = nameParts.slice(1).join(" ") || undefined;

    // 1. Create account in Clerk
    const clerkUser = await clerkClient.users.createUser({
      emailAddress: [email],
      password,
      firstName,
      lastName,
      publicMetadata: { role },
    });

    // 2. Insert corresponding hospital profile in MongoDB
    const now = new Date();
    const collection = mongoose.connection.collection("user");
    const newUserDoc = {
      clerkId: clerkUser.id,
      name,
      email,
      image: clerkUser.imageUrl || null,
      role,
      status: status || (role === "patient" ? "admitted" : "active"),
      banned: false,
      emailVerified: true,
      ...(specialization ? { specialization } : {}),
      ...(department ? { department } : {}),
      ...(age ? { age } : {}),
      ...(gender ? { gender } : {}),
      ...(bloodgroup ? { bloodgroup } : {}),
      ...(medicalHistory ? { medicalHistory } : {}),
      createdAt: now,
      updatedAt: now,
    };

    const inserted = await collection.insertOne(newUserDoc);
    const created = {
      ...newUserDoc,
      _id: inserted.insertedId,
      id: inserted.insertedId.toString(),
    };

    const io = req.app.get("io");
    if (io) {
      io.emit("notify_user_created");
    }

    res.status(201).json({ user: created });
  } catch (error: any) {
    console.error("Error creating Clerk user:", error);
    const clerkMsg =
      error?.errors?.[0]?.longMessage ||
      error?.errors?.[0]?.message ||
      error?.message ||
      "Failed to create user";
    res.status(400).json({ message: clerkMsg });
  }
};

export const banUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const queryId =
      id?.length === 24 ? new mongoose.Types.ObjectId(id as string) : id;
    const collection = mongoose.connection.collection("user");
    const existing = await collection.findOne({ _id: queryId as any });
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    if (existing.clerkId) {
      await clerkClient.users.banUser(existing.clerkId).catch(() => {});
    }
    await collection.updateOne(
      { _id: existing._id },
      { $set: { banned: true, updatedAt: new Date() } },
    );

    res.json({ message: "User banned successfully" });
  } catch (error) {
    console.error("Error banning user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const unbanUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const queryId =
      id?.length === 24 ? new mongoose.Types.ObjectId(id as string) : id;
    const collection = mongoose.connection.collection("user");
    const existing = await collection.findOne({ _id: queryId as any });
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    if (existing.clerkId) {
      await clerkClient.users.unbanUser(existing.clerkId).catch(() => {});
    }
    await collection.updateOne(
      { _id: existing._id },
      { $set: { banned: false, updatedAt: new Date() } },
    );

    res.json({ message: "User unbanned successfully" });
  } catch (error) {
    console.error("Error unbanning user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const queryId =
      id?.length === 24 ? new mongoose.Types.ObjectId(id as string) : id;
    const collection = mongoose.connection.collection("user");
    const existing = await collection.findOne({ _id: queryId as any });
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    if (existing.clerkId) {
      await clerkClient.users.deleteUser(existing.clerkId).catch(() => {});
    }
    await collection.deleteOne({ _id: existing._id });

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ message: "Server error" });
  }
};
