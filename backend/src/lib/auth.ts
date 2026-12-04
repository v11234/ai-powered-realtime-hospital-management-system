import "dotenv/config";
import type { Request } from "express";
import mongoose from "mongoose";
import { clerkClient, clerkMiddleware, getAuth } from "@clerk/express";

export { clerkClient, clerkMiddleware, getAuth };

export interface AuthenticatedUser {
  id: string;
  _id: mongoose.Types.ObjectId;
  clerkId: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
  status: string;
  banned?: boolean;
  department?: string;
  specialization?: string;
  age?: string;
  gender?: string;
  bloodgroup?: string;
  medicalHistory?: string;
}

/**
 * Resolves the authenticated Clerk user to their corresponding MongoDB `user` document.
 * Auto-links existing MongoDB users by email on first sign-in (e.g. seeded admin/staff),
 * or creates a new MongoDB patient record for brand-new Clerk sign-ups.
 */
export async function resolveMongoUser(
  req: Request,
): Promise<AuthenticatedUser | null> {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) {
    return null;
  }

  const collection = mongoose.connection.collection("user");

  // 1. Fast path: already linked by clerkId
  let mongoUser = await collection.findOne({ clerkId: clerkUserId });

  if (!mongoUser) {
    // 2. Fetch full user profile from Clerk
    const clerkUser = await clerkClient.users.getUser(clerkUserId);
    const primaryEmail =
      clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId,
      )?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      clerkUser.username ||
      primaryEmail?.split("@")[0] ||
      "User";

    const metadataRole =
      typeof clerkUser.publicMetadata?.role === "string"
        ? clerkUser.publicMetadata.role
        : undefined;

    // 3. Try linking an existing MongoDB user by email (e.g. seeded admin/staff)
    if (primaryEmail) {
      mongoUser = await collection.findOne({
        email: { $regex: new RegExp(`^${primaryEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      });

      if (mongoUser) {
        const updates: Record<string, any> = {
          clerkId: clerkUserId,
          updatedAt: new Date(),
        };
        if (!mongoUser.image && clerkUser.imageUrl) {
          updates.image = clerkUser.imageUrl;
        }
        await collection.updateOne({ _id: mongoUser._id }, { $set: updates });
        mongoUser = { ...mongoUser, ...updates };
      }
    }

    // 4. Otherwise create a brand-new MongoDB user record
    if (!mongoUser) {
      const now = new Date();
      const newUserDoc = {
        clerkId: clerkUserId,
        name: fullName,
        email: primaryEmail || "",
        image: clerkUser.imageUrl || null,
        role: metadataRole || "patient",
        status: "active",
        banned: false,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      };
      const inserted = await collection.insertOne(newUserDoc);
      mongoUser = { _id: inserted.insertedId, ...newUserDoc };
    }
  }

  return {
    ...mongoUser,
    id: mongoUser._id.toString(),
    _id: mongoUser._id,
    clerkId: mongoUser.clerkId || clerkUserId,
    name: mongoUser.name || "User",
    email: mongoUser.email || "",
    image: mongoUser.image || null,
    role: mongoUser.role || "patient",
    status: mongoUser.status || "active",
    banned: Boolean(mongoUser.banned),
  };
}
