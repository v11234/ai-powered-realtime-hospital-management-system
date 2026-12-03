import type { Request, Response } from "express";
import invoice from "../models/invoice";
import { fromNodeHeaders } from "better-auth/node";
import mongoose from "mongoose";
import { auth } from "../lib/auth";
import {
  initiateFapshiPayment,
  getFapshiPaymentStatus,
} from "../lib/fapshi";

export const getMyActiveInvoice = async (req: Request, res: Response) => {
  try {
    // 1. Get the current user from the session (populated by your requireAuth middleware)
    const currentUserId = (req as any).user.id;

    // 2. Find an active invoice for this specific patient
    // We look for 'draft' (still accumulating charges) or 'pending_payment' (ready to checkout)
    const activeInvoice = await invoice.findOne({
      patientId: currentUserId,
      status: { $in: ["draft", "pending_payment"] },
    });
    // 3. Return 404 if no bill exists
    if (!activeInvoice) {
      return res.status(404).json({ message: "No active invoice found" });
    }
    // 4. Return the invoice data
    res.status(200).json(activeInvoice);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// get billing history(you can remove status if you want to fetch all invoices)
export const getBillingHistory = async (req: Request, res: Response) => {
  try {
    const currentUserId = (req as any).user.id;
    const activeInvoice = await invoice.find({
      patientId: currentUserId,
      status: { $in: ["paid"] },
    });
    res.status(200).json(activeInvoice);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const allBilling = async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const billings = await invoice
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const count = await invoice.countDocuments();
    const collection = mongoose.connection.collection("user");
    const users = await collection
      .find(
        { role: "patient" },
        { projection: { password: 0, headers: 0, emailVerified: 0 } },
      )
      .toArray();

    // 4. Create a Lookup Map for instant access
    const userMap = new Map<string, any>();
    users.forEach((user) => {
      userMap.set(user._id.toString(), user);
    });

    const billingsWithUser = billings.map((billing) => {
      const user = userMap.get(billing.patientId.toString());
      return {
        ...billing,
        user: user || null, // If no user found, set user to null
      };
    });

    res.json({
      res: billingsWithUser,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalData: count,
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching billing history:", error);
    res.status(500).json({ message: "Failed to fetch billing history" });
  }
};

export const createCheckoutSession = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    // 1. Fetch the unique invoice from your database
    const userInvoice = await invoice.findById(id);
    if (!userInvoice || userInvoice.status === "paid") {
      return res
        .status(400)
        .json({ message: "Invalid or already paid invoice" });
    }

    // 2. Verify authenticated session
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userRole = (session.user as any).role;
    if (
      userInvoice.patientId !== session.user.id &&
      userRole !== "admin" &&
      userRole !== "superadmin"
    ) {
      return res
        .status(403)
        .json({ message: "Forbidden: Cannot pay another patient's invoice" });
    }

    // 3. Initiate Fapshi hosted checkout (MTN MoMo & Orange Money - XAF)
    const fapshiCheckout = await initiateFapshiPayment({
      amount: Math.round(userInvoice.totalAmount),
      email: session.user.email,
      userId: session.user.id,
      externalId: userInvoice._id.toString(),
      redirectUrl: `${process.env.FRONTEND_URL || "http://localhost:5173"}/profile/${userInvoice.patientId}?fapshi_invoice=${userInvoice._id.toString()}`,
      message: `Hospital Invoice #${userInvoice._id.toString().slice(-6)}`,
    });

    // 4. Save Fapshi transaction ID and checkout link to MongoDB
    userInvoice.status = "pending_payment";
    userInvoice.fapshiTransId = fapshiCheckout.transId;
    userInvoice.paymentLink = fapshiCheckout.link;
    await userInvoice.save();

    // 5. Return the Fapshi checkout URL to the frontend
    res.json({
      checkoutUrl: fapshiCheckout.link,
      transId: fapshiCheckout.transId,
    });
  } catch (error: any) {
    console.error("Fapshi Checkout Error:", error);
    res
      .status(500)
      .json({ message: error?.message || "Failed to generate payment link" });
  }
};

export const handleFapshiWebhook = async (req: Request, res: Response) => {
  try {
    const { transId, externalId } = req.body || {};

    if (!transId) {
      return res.status(400).json({ message: "Missing transId" });
    }

    // Always verify live transaction status with Fapshi API before updating DB
    const verified = await getFapshiPaymentStatus(transId);

    const targetInvoice =
      (externalId && (await invoice.findById(externalId))) ||
      (verified.externalId && (await invoice.findById(verified.externalId))) ||
      (await invoice.findOne({ fapshiTransId: transId }));

    if (!targetInvoice) {
      return res
        .status(200)
        .json({ received: true, message: "Invoice not found" });
    }

    if (verified.status === "SUCCESSFUL") {
      targetInvoice.status = "paid";
      targetInvoice.fapshiTransId = transId;
      if (verified.medium) {
        targetInvoice.paymentMedium = verified.medium;
      }
      await targetInvoice.save();

      const io = req.app.get("io");
      if (io) {
        io.emit("invoice_paid", {
          invoiceId: targetInvoice._id.toString(),
          patientId: targetInvoice.patientId,
        });
      }
      console.log(
        `✅ Invoice ${targetInvoice._id} marked as PAID via Fapshi (${verified.medium || "mobile money"})!`,
      );
    } else if (verified.status === "FAILED" || verified.status === "EXPIRED") {
      if (targetInvoice.status !== "paid") {
        targetInvoice.status = "draft";
        await targetInvoice.save();
      }
    }

    return res.status(200).json({ received: true, status: verified.status });
  } catch (error) {
    console.error("Fapshi Webhook Error:", error);
    return res.status(500).json({ message: "Webhook processing failed" });
  }
};

export const verifyInvoicePayment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentUser = (req as any).user;

    const targetInvoice = await invoice.findById(id);
    if (!targetInvoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    if (
      targetInvoice.patientId !== currentUser.id &&
      currentUser.role !== "admin" &&
      currentUser.role !== "superadmin"
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (targetInvoice.status === "paid") {
      return res.json({ status: "paid", invoice: targetInvoice });
    }

    if (!targetInvoice.fapshiTransId) {
      return res.json({ status: targetInvoice.status, invoice: targetInvoice });
    }

    const verified = await getFapshiPaymentStatus(targetInvoice.fapshiTransId);

    if (verified.status === "SUCCESSFUL") {
      targetInvoice.status = "paid";
      if (verified.medium) {
        targetInvoice.paymentMedium = verified.medium;
      }
      await targetInvoice.save();

      const io = req.app.get("io");
      if (io) {
        io.emit("invoice_paid", {
          invoiceId: targetInvoice._id.toString(),
          patientId: targetInvoice.patientId,
        });
      }
    } else if (verified.status === "FAILED" || verified.status === "EXPIRED") {
      targetInvoice.status = "draft";
      await targetInvoice.save();
    }

    return res.json({
      fapshiStatus: verified.status,
      status: targetInvoice.status,
      invoice: targetInvoice,
    });
  } catch (error: any) {
    console.error("Fapshi Verify Error:", error);
    return res
      .status(500)
      .json({ message: error?.message || "Failed to verify payment status" });
  }
};
