export type Role =
  | "all"
  | "admin"
  | "doctor"
  | "nurse"
  | "pharmacist"
  | "lab_tech"
  | "patient";
// src/types/index.ts

// --- 1. PATIENT STATUSES ---
// Clinical states for patients
export type PatientStatus =
  | "admitted"
  | "in_treatment"
  | "observation"
  | "discharged"
  | "follow_up"
  | "deceased"; // Optional, but common in HMS

// --- 2. STAFF STATUSES ---
// Employment/Availability states for Doctors, Nurses, etc.
export type StaffStatus = "active" | "on_leave" | "suspended" | "resigned";

// --- 3. COMBINED USER STATUS ---
// The actual type used in the generic User interface
export type UserStatus = PatientStatus | StaffStatus;

export interface LabResult {
  _id: string;
  patientId: string;
  testType: string;
  bodyPart: string;
  imageUrl: string;
  aiAnalysis: string;
  status: "pending" | "analyzed" | "reviewed";
  doctorNotes: string;
  createdAt: string;
}

export interface User {
  _id: string; // MongoDB uses _id. Change to 'id' if you transform it on backend.
  name: string;
  email: string;
  image?: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  status: UserStatus;
  banned: boolean; // For staff, indicates if they are banned from the system
  specialization?: string;
  gender?: string;
  bloodgroup?: string;
  medicalHistory?: string;
  age?: string;
  department?: string;
  labResults?: LabResult[];
  prescriptions?: string[];
  appointmentsXRay?: string[];
  assignedDoctorId?: string | null;
  assignedNurseId?: string | null;
  triageReasoning?: string;
  assignedDoctorName?: string;
  assignedNurseName?: string;
}

export interface PaginatedResponse<T> {
  res: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalData: number;
    limit: number;
  };
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  type: "system" | "assignment" | "lab_result" | "alert";
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface WebPushSubscription {
  userId: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface ActivityLog {
  _id: string;
  user: User; // Who did it?
  action: string; // "Created Exam", "Registered Student"
  details?: string;
  createdAt: Date;
}

export interface invoice {
  _id: string;
  user: User;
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

export interface appointment {
  _id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  nurseId?: string;
  date: string;
  time: string;
  reason: string;
  status: "scheduled" | "confirmed" | "completed" | "cancelled";
  isVirtual: boolean;
  meetingId?: string;
  meetingUrl?: string;
  createdAt?: string;
}

export interface Medication {
  _id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  unit: string;
  unitPrice: number;
  reorderLevel: number;
  expiryDate?: string;
}

export interface Prescription {
  _id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  medicationId: string;
  medicationName: string;
  dosage: string;
  quantity: number;
  unitPrice: number;
  instructions?: string;
  status: "pending" | "dispensed" | "cancelled";
  dispensedBy?: string;
  dispensedAt?: string;
  createdAt: string;
}

export interface HospitalSettings {
  _id?: string;
  hospitalName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  consultationFee: number;
  xrayFee: number;
  labTestFee: number;
  fapshiConfigured?: boolean;
  fapshiEnv?: string;
}
