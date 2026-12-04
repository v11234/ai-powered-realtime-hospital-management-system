import mongoose, { Schema, Document } from "mongoose";

export interface IMedication extends Document {
  name: string;
  sku: string;
  category: string;
  stock: number;
  unit: string;
  unitPrice: number; // in XAF (FCFA)
  reorderLevel: number;
  expiryDate?: string;
  createdAt: Date;
}

const MedicationSchema = new Schema(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true, unique: true },
    category: { type: String, default: "General" },
    stock: { type: Number, default: 0 },
    unit: { type: String, default: "pack" },
    unitPrice: { type: Number, required: true },
    reorderLevel: { type: Number, default: 10 },
    expiryDate: { type: String },
  },
  { timestamps: true },
);

export default mongoose.model<IMedication>("Medication", MedicationSchema);
