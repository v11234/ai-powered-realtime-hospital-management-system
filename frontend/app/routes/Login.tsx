import type { Route } from "../+types/root";
import { Activity, AlertCircle } from "lucide-react";
import { Navigate } from "react-router";
import { SignIn, useClerk } from "@clerk/react";
import { authClient } from "@/lib/auth-client";
import Loader from "@/components/global/Loader";
import { Button } from "@/components/ui/button";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Login | MedFlow AI" },
    { name: "description", content: "Sign in to MedFlow AI Hospital System" },
  ];
}

const Login = () => {
  const {
    data: session,
    isPending,
    isSignedIn,
    error,
    refetch,
  } = authClient.useSession();
  const { signOut } = useClerk();

  if (isPending) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <Loader label="Signing you in..." />
      </div>
    );
  }

  if (session) {
    const target =
      session.user.role === "patient"
        ? `/profile/${session.user.id}`
        : "/dashboard";
    return <Navigate to={target} replace />;
  }

  if (isSignedIn && !session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
        <div className="max-w-md w-full rounded-xl border bg-card p-6 text-center space-y-4 shadow-sm">
          <AlertCircle className="mx-auto size-10 text-destructive" />
          <h2 className="text-lg font-bold">Could not load your profile</h2>
          <p className="text-sm text-muted-foreground">
            {(error as Error)?.message ||
              "Signed in with Clerk, but the backend /api/me request failed. Check that the backend is running and CLERK_SECRET_KEY is configured."}
          </p>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => refetch()}>Retry</Button>
            <Button
              variant="outline"
              onClick={() => signOut({ redirectUrl: "/login" })}
            >
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="mb-6 flex items-center gap-3">
        <div className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl shadow-lg shadow-primary/25">
          <Activity className="size-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight">MedFlow AI</h1>
          <p className="text-xs text-muted-foreground">
            Smart Hospital Management System
          </p>
        </div>
      </div>

      <div className="w-full flex justify-center">
        <SignIn
          routing="hash"
          fallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        />
      </div>
    </div>
  );
};

export default Login;
