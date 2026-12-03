export interface FapshiInitiatePayPayload {
  amount: number;
  email?: string;
  redirectUrl?: string;
  userId?: string;
  externalId?: string;
  message?: string;
}

export interface FapshiInitiatePayResponse {
  message: string;
  link: string;
  transId: string;
  dateInitiated: string;
}

export interface FapshiDirectPayPayload {
  amount: number;
  phone: string;
  medium?: "mobile money" | "orange money";
  name?: string;
  email?: string;
  userId?: string;
  externalId?: string;
  message?: string;
}

export interface FapshiPaymentStatusResponse {
  transId: string;
  status: "CREATED" | "PENDING" | "SUCCESSFUL" | "FAILED" | "EXPIRED";
  medium?: string;
  serviceName?: string;
  amount: number;
  revenue?: number;
  payerName?: string;
  email?: string;
  redirectUrl?: string;
  externalId?: string;
  userId?: string;
  webhook?: string;
  financialTransId?: string;
  dateInitiated?: string;
  dateConfirmed?: string;
}

const getBaseUrl = () => {
  return process.env.FAPSHI_ENV === "live"
    ? "https://live.fapshi.com"
    : "https://sandbox.fapshi.com";
};

const getHeaders = () => {
  const apiuser = process.env.FAPSHI_API_USER;
  const apikey = process.env.FAPSHI_API_KEY;

  if (!apiuser || !apikey) {
    throw new Error(
      "Missing Fapshi credentials. Set FAPSHI_API_USER and FAPSHI_API_KEY in backend/.env",
    );
  }

  return {
    "Content-Type": "application/json",
    apiuser,
    apikey,
  };
};

/**
 * Generates a Fapshi hosted checkout link supporting MTN MoMo & Orange Money.
 */
export async function initiateFapshiPayment(
  payload: FapshiInitiatePayPayload,
): Promise<FapshiInitiatePayResponse> {
  const amount = Math.round(payload.amount);
  if (amount < 100) {
    throw new Error("Fapshi requires a minimum payment amount of 100 XAF.");
  }

  const response = await fetch(`${getBaseUrl()}/initiate-pay`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      ...payload,
      amount,
    }),
  });

  const data = (await response.json()) as any;
  if (!response.ok) {
    throw new Error(data?.message || "Failed to initiate Fapshi payment");
  }

  return data as FapshiInitiatePayResponse;
}

/**
 * Sends a direct Mobile Money / Orange Money payment prompt to a Cameroon phone number.
 */
export async function directFapshiPayment(
  payload: FapshiDirectPayPayload,
): Promise<{ message: string; transId: string; dateInitiated: string }> {
  const amount = Math.round(payload.amount);
  if (amount < 100) {
    throw new Error("Fapshi requires a minimum payment amount of 100 XAF.");
  }

  const response = await fetch(`${getBaseUrl()}/direct-pay`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      ...payload,
      amount,
    }),
  });

  const data = (await response.json()) as any;
  if (!response.ok) {
    throw new Error(data?.message || "Failed to initiate Fapshi direct pay");
  }

  return data;
}

/**
 * Verifies the live status of a Fapshi transaction by transId.
 */
export async function getFapshiPaymentStatus(
  transId: string,
): Promise<FapshiPaymentStatusResponse> {
  const response = await fetch(
    `${getBaseUrl()}/payment-status/${encodeURIComponent(transId)}`,
    {
      method: "GET",
      headers: getHeaders(),
    },
  );

  const data = (await response.json()) as any;
  if (!response.ok) {
    throw new Error(data?.message || "Failed to fetch Fapshi payment status");
  }

  return data as FapshiPaymentStatusResponse;
}
