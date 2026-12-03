import mongoose, { Schema, Document } from "mongoose";

export interface IInvoice extends Document {
  patientId: string;
  fapshiTransId?: string; // Links to Fapshi transaction
  paymentMedium?: string; // e.g., "mobile money" | "orange money"
  paymentLink?: string;
  status: "draft" | "pending_payment" | "paid";
  items: Array<{
    description: string; // e.g., "Chest X-Ray"
    quantity: number;
    unitPrice: number; // in XAF (FCFA)
    totalPrice: number;
  }>;
  totalAmount: number; // Sum of all items in XAF (FCFA)
  createdAt: Date;
}

const InvoiceSchema = new Schema(
  {
    patientId: { type: String, required: true },
    fapshiTransId: { type: String },
    paymentMedium: { type: String },
    paymentLink: { type: String },
    status: {
      type: String,
      enum: ["draft", "pending_payment", "paid"],
      default: "draft",
    },
    items: [
      {
        description: String,
        quantity: Number,
        unitPrice: Number,
        totalPrice: Number,
      },
    ],
    totalAmount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model<IInvoice>("Invoice", InvoiceSchema);
