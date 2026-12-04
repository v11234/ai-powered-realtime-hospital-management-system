import mongoose, { Schema, Document } from "mongoose";

export interface IAppointment extends Document {
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  reason: string;
  status: "scheduled" | "confirmed" | "completed" | "cancelled";
  isVirtual: boolean;
  meetingId?: string;
  meetingUrl?: string;
  createdAt: Date;
}

const AppointmentSchema = new Schema(
  {
    patientId: { type: String, required: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true },
    doctorName: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ["scheduled", "confirmed", "completed", "cancelled"],
      default: "scheduled",
    },
    isVirtual: { type: Boolean, default: true },
    meetingId: { type: String },
    meetingUrl: { type: String },
  },
  { timestamps: true },
);

export default mongoose.model<IAppointment>("Appointment", AppointmentSchema);
