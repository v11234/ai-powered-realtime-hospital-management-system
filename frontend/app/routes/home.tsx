import { Navigate } from "react-router";
import { authClient } from "@/lib/auth-client";
import Loader from "@/components/global/Loader";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "MedFlow AI | Hospital Management System" },
    { name: "description", content: "AI-powered Hospital Management System" },
  ];
}

export default function Home() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader label="Loading MedFlow..." />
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

  return <Navigate to="/login" replace />;
}
