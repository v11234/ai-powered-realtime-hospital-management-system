import { useAuth, useUser } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { API_URL, authFetch } from "./api";

export interface SessionUser {
  id: string;
  _id?: string;
  clerkId?: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
  status?: string;
  banned?: boolean;
  department?: string;
  specialization?: string;
  age?: string;
  gender?: string;
  bloodgroup?: string;
  medicalHistory?: string;
}

export interface AppSession {
  user: SessionUser;
}

async function fetchMe(
  getToken?: () => Promise<string | null>,
): Promise<AppSession | null> {
  const headers: Record<string, string> = {};
  if (getToken) {
    const token = await getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await authFetch(`${API_URL}/me`, { headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      body?.message || `Failed to verify session (HTTP ${res.status})`,
    );
  }
  const data = await res.json();
  return data?.user ? { user: data.user } : null;
}

export const authClient = {
  /**
   * React hook backed by Clerk + MongoDB `/api/me` so every component
   * receives the user's MongoDB `id`, `role`, and hospital profile fields.
   */
  useSession() {
    const { isLoaded: isAuthLoaded, isSignedIn, getToken } = useAuth();
    const { isLoaded: isUserLoaded, user: clerkUser } = useUser();

    const clerkReady = isAuthLoaded && isUserLoaded;

    const { data, isLoading, error, refetch } = useQuery({
      queryKey: ["auth-me", clerkUser?.id],
      queryFn: () => fetchMe(getToken),
      enabled: clerkReady && Boolean(isSignedIn),
      staleTime: 60 * 1000,
      retry: 2,
    });

    const isPending = !clerkReady || (Boolean(isSignedIn) && isLoading);

    return {
      data: isSignedIn ? (data ?? null) : null,
      isPending,
      isSignedIn: Boolean(isSignedIn),
      error,
      refetch,
    };
  },

  async getSession(): Promise<{ data: AppSession | null }> {
    try {
      const session = await fetchMe();
      return { data: session };
    } catch {
      return { data: null };
    }
  },

  admin: {
    async createUser(params: {
      name: string;
      email: string;
      password: string;
      role?: string;
      data?: Record<string, any>;
    }) {
      const res = await authFetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(params.data || {}),
          name: params.name,
          email: params.email,
          password: params.password,
          role: params.role || params.data?.role || "patient",
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          data: null,
          error: new Error(body?.message || "Failed to create user"),
        };
      }
      return { data: body, error: null };
    },

    async banUser({ userId }: { userId: string }) {
      const res = await authFetch(`${API_URL}/users/${userId}/ban`, {
        method: "POST",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          data: null,
          error: new Error(body?.message || "Failed to ban user"),
        };
      }
      return { data: body, error: null };
    },

    async unbanUser({ userId }: { userId: string }) {
      const res = await authFetch(`${API_URL}/users/${userId}/unban`, {
        method: "POST",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          data: null,
          error: new Error(body?.message || "Failed to unban user"),
        };
      }
      return { data: body, error: null };
    },

    async removeUser({ userId }: { userId: string }) {
      const res = await authFetch(`${API_URL}/users/${userId}`, {
        method: "DELETE",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          data: null,
          error: new Error(body?.message || "Failed to delete user"),
        };
      }
      return { data: body, error: null };
    },
  },
};
