import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUsers, updateUser } from "@/lib/api";
import type { Role } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/global/Loader";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Roles & Permissions | MedFlow AI" }];
}

const ROLES: Role[] = [
  "admin",
  "doctor",
  "nurse",
  "pharmacist",
  "lab_tech",
  "patient",
];

export default function SettingsRoles() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["all-users-roles"],
    queryFn: () => getUsers({ role: "all", page: 1, limit: 100 }),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: Role }) =>
      updateUser({ userId, userData: { role } }),
    onSuccess: () => {
      toast.success("Role updated and synced with Clerk!");
      queryClient.invalidateQueries({ queryKey: ["all-users-roles"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading users..." />
      </div>
    );
  }

  const users = data?.res || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">
          Roles &amp; Permissions
        </h1>
        <p className="text-muted-foreground text-sm">
          Assign roles across hospital staff and patients. Changes sync directly
          with MongoDB and Clerk.
        </p>
      </div>

      <Card className="card rounded-xl shadow-sm">
        <CardContent className="pt-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Assigned Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u._id}>
                  <TableCell className="font-semibold">{u.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {u.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {u.status || "active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <select
                      className="rounded-md border bg-background px-2.5 py-1.5 text-sm capitalize"
                      value={u.role}
                      disabled={roleMutation.isPending}
                      onChange={(e) =>
                        roleMutation.mutate({
                          userId: u._id,
                          role: e.target.value as Role,
                        })
                      }
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
