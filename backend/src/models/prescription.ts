import mongoose, { Schema, Document } from "mongoose";

export interface IPrescription extends Document {
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  medicationId: mongoose.Types.ObjectId;
  medicationName: string;
  dosage: string;
  quantity: number;
  unitPrice: number; // XAF
  instructions?: string;
  status: "pending" | "dispensed" | "cancelled";
  dispensedBy?: string;
  dispensedAt?: Date;
  createdAt: Date;
}

const PrescriptionSchema = new Schema(
  {
    patientId: { type: String, required: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true },
    doctorName: { type: String, required: true },
    medicationId: {
      type: Schema.Types.ObjectId,
      ref: "Medication",
      required: true,
    },
    medicationName: { type: String, required: true },
    dosage: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    instructions: { type: String },
    status: {
      type: String,
      enum: ["pending", "dispensed", "cancelled"],
      default: "pending",
    },
    dispensedBy: { type: String },
    dispensedAt: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model<IPrescription>(
  "Prescription",
  PrescriptionSchema,
);
