import mongoose, { Schema, Document } from "mongoose";

export interface IHospitalSettings extends Document {
  hospitalName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  consultationFee: number; // XAF
  xrayFee: number; // XAF
  labTestFee: number; // XAF
  updatedAt: Date;
}

const HospitalSettingsSchema = new Schema(
  {
    hospitalName: { type: String, default: "MedFlow AI Hospital" },
    tagline: { type: String, default: "AI-Powered Healthcare Management" },
    address: { type: String, default: "Yaounde, Cameroon" },
    phone: { type: String, default: "+237 6XX XXX XXX" },
    email: { type: String, default: "contact@medflow.cm" },
    currency: { type: String, default: "XAF" },
    consultationFee: { type: Number, default: 10000 },
    xrayFee: { type: Number, default: 15000 },
    labTestFee: { type: Number, default: 5000 },
  },
  { timestamps: true },
);

export default mongoose.model<IHospitalSettings>(
  "HospitalSettings",
  HospitalSettingsSchema,
);
