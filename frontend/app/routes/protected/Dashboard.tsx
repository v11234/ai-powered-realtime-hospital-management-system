import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";
import { getUsers } from "@/lib/api";
import Loader from "@/components/global/Loader";
import { useNavigate } from "react-router";
import type { Role } from "@/types";
import QuickActions from "@/components/dashboard/QuickActions";
import StatsCards from "@/components/global/StatsCards";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import ActiveAssignmentsBoard from "@/components/dashboard/ActiveAssignmentsBoard";

export function meta() {
  return [{ title: "Dashboard | MedFlow AI" }];
}

export default function HMSDashboard() {
  const { data: session, isPending: isAuthLoading } = authClient.useSession();
  const navigate = useNavigate();
  const user = session?.user;

  useEffect(() => {
    if (user?.role === "patient" && user.id) {
      navigate(`/profile/${user.id}`, { replace: true });
    }
  }, [user?.role, user?.id, navigate]);

  const { data: userData, isLoading: isDataLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: () => getUsers({ role: "patient", limit: 100 }),
    enabled: Boolean(user && user.role !== "patient"),
  });

  if (isAuthLoading || isDataLoading) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center">
        <Loader label="Preparing Dashboard..." />
      </div>
    );
  }

  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1. Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            MedFlow Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.name}. Here&apos;s what&apos;s happening today.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <QuickActions role={user?.role as Role} />
        </div>
      </div>

      {/* 2. Top Level Stats */}
      <StatsCards data={userData?.res || []} />

      {/* 3. Main Grid Layout */}
      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <section className="card p-4 sm:p-6 rounded-xl shadow-sm hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base sm:text-lg font-bold">
                    Revenue Overview
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Monthly settled hospital revenue (XAF)
                  </p>
                </div>
              </div>
              <RevenueChart />
            </section>
          </div>
          <div className="lg:col-span-4">
            <section className="card p-4 sm:p-6 rounded-xl shadow-sm hover:shadow-md h-full">
              <h3 className="text-base sm:text-lg font-bold mb-4">
                Recent Activity
              </h3>
              <RecentActivity />
            </section>
          </div>
        </div>
      )}

      {/* 4. Active Assignments Board */}
      <section className="card p-4 sm:p-6 rounded-xl shadow-sm hover:shadow-md">
        <ActiveAssignmentsBoard />
      </section>
    </div>
  );
}
