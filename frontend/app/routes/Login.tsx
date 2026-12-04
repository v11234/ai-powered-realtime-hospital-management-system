import type { Route } from "../+types/root";
import { Activity } from "lucide-react";
import { Navigate } from "react-router";
import { SignIn } from "@clerk/react";
import { authClient } from "@/lib/auth-client";
import Loader from "@/components/global/Loader";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Login | MedFlow AI" },
    { name: "description", content: "Sign in to MedFlow AI Hospital System" },
  ];
}

const Login = () => {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <Loader label="Loading..." />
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <div className="mb-6 flex items-center gap-3">
        <div className="bg-primary text-white flex size-10 items-center justify-center rounded-xl shadow-md">
          <Activity className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">MedFlow AI</h1>
          <p className="text-xs text-muted-foreground">
            Hospital Management System
          </p>
        </div>
      </div>

      <SignIn
        routing="hash"
        fallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
      />
    </div>
  );
};

export default Login;
