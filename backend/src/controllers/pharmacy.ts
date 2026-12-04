import type { Request, Response } from "express";
import mongoose from "mongoose";
import Medication from "../models/medication";
import Prescription from "../models/prescription";
import { inngest } from "../inngest/client";
import { logActivity } from "../lib/activity";

export const getMedications = async (_req: Request, res: Response) => {
  try {
    const meds = await Medication.find().sort({ name: 1 });
    res.json(meds);
  } catch (error) {
    console.error("Error fetching medications:", error);
    res.status(500).json({ message: "Failed to fetch medications" });
  }
};

export const createMedication = async (req: Request, res: Response) => {
  try {
    const { name, sku, category, stock, unit, unitPrice, reorderLevel, expiryDate } =
      req.body;
    if (!name || !sku || unitPrice === undefined) {
      return res
        .status(400)
        .json({ message: "Name, SKU, and unit price (XAF) are required" });
    }
    const med = await Medication.create({
      name,
      sku,
      category: category || "General",
      stock: Number(stock) || 0,
      unit: unit || "pack",
      unitPrice: Number(unitPrice),
      reorderLevel: Number(reorderLevel) || 10,
      expiryDate,
    });
    await logActivity(
      (req as any).user.id,
      "Added Medication",
      `Added ${med.name} (${med.stock} ${med.unit})`,
    );
    res.status(201).json(med);
  } catch (error: any) {
    console.error("Error creating medication:", error);
    res.status(400).json({ message: error?.message || "Failed to add medication" });
  }
};

export const updateMedicationStock = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { stock, unitPrice, reorderLevel } = req.body;
    const updated = await Medication.findByIdAndUpdate(
      id,
      {
        $set: {
          ...(stock !== undefined ? { stock: Number(stock) } : {}),
          ...(unitPrice !== undefined ? { unitPrice: Number(unitPrice) } : {}),
          ...(reorderLevel !== undefined
            ? { reorderLevel: Number(reorderLevel) }
            : {}),
        },
      },
      { new: true },
    );
    if (!updated) {
      return res.status(404).json({ message: "Medication not found" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Error updating medication:", error);
    res.status(500).json({ message: "Failed to update medication" });
  }
};

export const getPrescriptions = async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const filter: Record<string, any> = {};
    if (status && status !== "all") {
      filter.status = status;
    }
    const list = await Prescription.find(filter).sort({ createdAt: -1 });
    res.json(list);
  } catch (error) {
    console.error("Error fetching prescriptions:", error);
    res.status(500).json({ message: "Failed to fetch prescriptions" });
  }
};

export const createPrescription = async (req: Request, res: Response) => {
  try {
    const { patientId, medicationId, dosage, quantity, instructions } = req.body;
    const currentUser = (req as any).user;

    if (!patientId || !medicationId || !dosage || !quantity) {
      return res.status(400).json({
        message: "Patient, medication, dosage, and quantity are required",
      });
    }

    const med = await Medication.findById(medicationId);
    if (!med) {
      return res.status(404).json({ message: "Medication not found" });
    }

    const patientQueryId =
      patientId.length === 24
        ? new mongoose.Types.ObjectId(patientId)
        : patientId;
    const patient = await mongoose.connection
      .collection("user")
      .findOne({ _id: patientQueryId as any });

    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    const prescription = await Prescription.create({
      patientId: patient._id.toString(),
      patientName: patient.name || patient.email,
      doctorId: currentUser.id,
      doctorName: currentUser.name,
      medicationId: med._id,
      medicationName: med.name,
      dosage,
      quantity: Number(quantity),
      unitPrice: med.unitPrice,
      instructions,
      status: "pending",
    });

    await logActivity(
      currentUser.id,
      "Created Prescription",
      `Prescribed ${quantity}x ${med.name} for ${patient.name}`,
    );

    res.status(201).json(prescription);
  } catch (error) {
    console.error("Error creating prescription:", error);
    res.status(500).json({ message: "Failed to create prescription" });
  }
};

export const dispensePrescription = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentUser = (req as any).user;

    const prescription = await Prescription.findById(id);
    if (!prescription) {
      return res.status(404).json({ message: "Prescription not found" });
    }
    if (prescription.status === "dispensed") {
      return res.status(400).json({ message: "Prescription already dispensed" });
    }

    const med = await Medication.findById(prescription.medicationId);
    if (!med) {
      return res.status(404).json({ message: "Medication not found" });
    }
    if (med.stock < prescription.quantity) {
      return res.status(400).json({
        message: `Insufficient stock for ${med.name} (available: ${med.stock})`,
      });
    }

    med.stock -= prescription.quantity;
    await med.save();

    prescription.status = "dispensed";
    prescription.dispensedBy = currentUser.name;
    prescription.dispensedAt = new Date();
    await prescription.save();

    // Add pharmacy charge to patient's draft invoice (in XAF)
    const totalCharge = prescription.unitPrice * prescription.quantity;
    try {
      await inngest.send({
        name: "billing/charge.added",
        data: {
          patientId: prescription.patientId,
          description: `Pharmacy: ${prescription.medicationName} x${prescription.quantity}`,
          amount: totalCharge,
        },
      });
    } catch (inngestErr) {
      console.warn("Inngest billing event skipped:", inngestErr);
    }

    await logActivity(
      currentUser.id,
      "Dispensed Medication",
      `Dispensed ${prescription.quantity}x ${prescription.medicationName} to ${prescription.patientName} (${totalCharge.toLocaleString()} XAF)`,
    );

    res.json({ prescription, remainingStock: med.stock });
  } catch (error) {
    console.error("Error dispensing prescription:", error);
    res.status(500).json({ message: "Failed to dispense prescription" });
  }
};
