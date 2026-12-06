import type {
  PaginatedResponse,
  Role,
  User,
  LabResult,
  ActivityLog,
  invoice,
} from "@/types";

const BASE_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "");

export const API_URL = `${BASE_URL}/api`;

type TokenGetter = () => Promise<string | null>;
let clerkTokenGetter: TokenGetter | null = null;

export function registerClerkTokenGetter(getter: TokenGetter) {
  clerkTokenGetter = getter;
}

/**
 * Wrapper around `fetch` that automatically attaches the Clerk session JWT
 * as a Bearer token (works both cross-origin in local dev and same-origin on Vercel).
 */
export async function authFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);

  if (clerkTokenGetter) {
    try {
      const token = await clerkTokenGetter();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    } catch {
      // Proceed without Bearer token if Clerk hasn't initialized yet
    }
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });
}

export const getUsers = async (params: {
  role: Role;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<User>> => {
  const query = new URLSearchParams({
    role: params.role,
    page: (params.page || 1).toString(),
    limit: (params.limit || 10).toString(),
  }).toString();

  const res = await authFetch(`${API_URL}/users?${query}`);

  if (!res.ok) throw new Error("Failed");

  return res.json();
};

export const triggerAdmission = async ({
  patientId,
  admissionReason,
}: {
  patientId: string;
  admissionReason: string;
}) => {
  const res = await authFetch(`${API_URL}/users/${patientId}/admit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ admissionReason }),
  });
  if (!res.ok) throw new Error("Failed to start admission process");
  return res.json();
};

interface UpdateUserParams {
  userId: string;
  userData: Partial<User> & Record<string, any>;
}

export const updateUser = async ({ userId, userData }: UpdateUserParams) => {
  const res = await authFetch(`${API_URL}/users/update/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to update user");
  }

  return res.json();
};

export const createActityLog = async (data: {
  userId: string;
  action: string;
  details?: string;
}) => {
  const res = await authFetch(`${API_URL}/activity-logs/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create activity log");
  return res.json();
};

export const getPatientLabResults = async (
  patientId: string,
): Promise<LabResult[]> => {
  const res = await authFetch(`${API_URL}/lab-results/patient/${patientId}`, {
    method: "GET",
  });
  if (!res.ok) throw new Error("Failed to fetch lab results");
  return res.json();
};

export const updateLabResult = async ({
  id,
  data,
}: {
  id: string;
  data: { doctorNotes?: string; status?: string };
}) => {
  const res = await authFetch(`${API_URL}/lab-results/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update lab result");
  return res.json();
};

export const createLabResult = async (data: {
  patientId: string;
  testType: string;
  bodyPart: string;
  imageUrl: string;
  aiAnalysis?: string;
}) => {
  const res = await authFetch(`${API_URL}/lab-results`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to create lab result");
  }

  return res.json();
};

export const deleteFile = async ({ file }: { file: string }) => {
  const res = await authFetch(`${API_URL}/uploadthing/delete`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fileUrl: file }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to delete file");
  }

  return res.json();
};

export const getActivityLogs = async (params: {
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<ActivityLog>> => {
  const query = new URLSearchParams({
    page: (params.page || 1).toString(),
    limit: (params.limit || 10).toString(),
  }).toString();

  const res = await authFetch(`${API_URL}/activity-logs?${query}`);

  if (!res.ok) throw new Error("Failed to fetch activity logs");

  return res.json();
};

export const getUserById = async (userId: string) => {
  const res = await authFetch(`${API_URL}/users/profile/${userId}`);
  if (!res.ok) throw new Error("Failed to fetch user");
  return res.json();
};

export const getMyActiveInvoice = async () => {
  const res = await authFetch(`${API_URL}/invoices/my-active-invoice`);
  if (!res.ok) {
    if (res.status === 404) return null; // No active invoice
    throw new Error("Failed to fetch invoice");
  }
  return res.json();
};

export const createCheckoutSession = async (invoiceId: string) => {
  const res = await authFetch(`${API_URL}/invoices/${invoiceId}/checkout`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to initiate checkout");
  return res.json();
};

export const getBillingHistory = async (userId: string) => {
  const res = await authFetch(`${API_URL}/invoices/history/${userId}`);
  if (!res.ok) throw new Error("Failed to fetch billing history");
  return res.json();
};

export const getAllInvoices = async (data?: {
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<invoice>> => {
  const params = new URLSearchParams();
  if (data?.page) params.set("page", String(data.page));
  if (data?.limit) params.set("limit", String(data.limit));
  const query = params.toString();
  const res = await authFetch(`${API_URL}/invoices${query ? `?${query}` : ""}`);
  if (!res.ok) throw new Error("Failed to fetch invoices");
  return res.json();
};

export const verifyInvoicePayment = async (invoiceId: string) => {
  const res = await authFetch(`${API_URL}/invoices/${invoiceId}/verify`, {
    method: "GET",
  });
  if (!res.ok) throw new Error("Failed to verify Fapshi payment status");
  return res.json();
};

export const fetchNotifications = async () => {
  const res = await authFetch(`${API_URL}/notifications`);
  if (!res.ok) throw new Error("Failed to fetch notifications");
  return res.json();
};

export const markAsRead = async (id: string) => {
  const res = await authFetch(`${API_URL}/notifications/${id}/read`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to mark as read");
  return res.json();
};

// --- PHARMACY ---
export const getMedications = async () => {
  const res = await authFetch(`${API_URL}/pharmacy/medications`);
  if (!res.ok) throw new Error("Failed to fetch medications");
  return res.json();
};

export const createMedication = async (data: {
  name: string;
  sku: string;
  category: string;
  stock: number;
  unit: string;
  unitPrice: number;
  reorderLevel?: number;
  expiryDate?: string;
}) => {
  const res = await authFetch(`${API_URL}/pharmacy/medications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to add medication");
  }
  return res.json();
};

export const updateMedicationStock = async ({
  id,
  stock,
}: {
  id: string;
  stock: number;
}) => {
  const res = await authFetch(`${API_URL}/pharmacy/medications/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stock }),
  });
  if (!res.ok) throw new Error("Failed to update stock");
  return res.json();
};

export const getPrescriptions = async (status?: string) => {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  const res = await authFetch(`${API_URL}/pharmacy/prescriptions${q}`);
  if (!res.ok) throw new Error("Failed to fetch prescriptions");
  return res.json();
};

export const createPrescription = async (data: {
  patientId: string;
  medicationId: string;
  dosage: string;
  quantity: number;
  instructions?: string;
}) => {
  const res = await authFetch(`${API_URL}/pharmacy/prescriptions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create prescription");
  }
  return res.json();
};

export const dispensePrescription = async (id: string) => {
  const res = await authFetch(`${API_URL}/pharmacy/prescriptions/${id}/dispense`, {
    method: "POST",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to dispense prescription");
  }
  return res.json();
};

// --- LABORATORY ---
export const getAllLabResults = async () => {
  const res = await authFetch(`${API_URL}/lab-results`);
  if (!res.ok) throw new Error("Failed to fetch lab results");
  return res.json();
};

// --- APPOINTMENTS / TELEMEDICINE ---
export const getAppointments = async () => {
  const res = await authFetch(`${API_URL}/appointments`);
  if (!res.ok) throw new Error("Failed to fetch appointments");
  return res.json();
};

export const getDoctorsList = async () => {
  const res = await authFetch(`${API_URL}/users/doctors`);
  if (!res.ok) throw new Error("Failed to fetch doctors");
  return res.json();
};

export const createAppointment = async (data: {
  patientId?: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string;
  isVirtual: boolean;
}) => {
  const res = await authFetch(`${API_URL}/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to book appointment");
  }
  return res.json();
};

export const updateAppointmentStatus = async ({
  id,
  status,
}: {
  id: string;
  status: string;
}) => {
  const res = await authFetch(`${API_URL}/appointments/${id}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update appointment status");
  return res.json();
};

// --- SETTINGS ---
export const getHospitalSettings = async () => {
  const res = await authFetch(`${API_URL}/settings`);
  if (!res.ok) throw new Error("Failed to fetch hospital settings");
  return res.json();
};

export const updateHospitalSettings = async (data: Record<string, any>) => {
  const res = await authFetch(`${API_URL}/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update settings");
  return res.json();
};

// --- GEMINI AI ---
export const askAiAssistant = async (data: {
  prompt: string;
  patientId?: string;
}) => {
  const res = await authFetch(`${API_URL}/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || "AI request failed");
  return body as { reply: string };
};

export const runAiTriage = async ({
  patientId,
  admissionReason,
}: {
  patientId: string;
  admissionReason?: string;
}) => {
  const res = await authFetch(`${API_URL}/ai/triage/${patientId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ admissionReason }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || "AI triage failed");
  return body;
};

export const analyzeLabWithAi = async (labResultId: string) => {
  const res = await authFetch(`${API_URL}/ai/analyze-lab/${labResultId}`, {
    method: "POST",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || "AI lab analysis failed");
  return body;
};
