import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
  getDoctorsList,
  getUsers,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { appointment, User } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Loader from "@/components/global/Loader";
import { Video, Plus, Calendar, Check, X } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Appointments & Telemedicine | MedFlow AI" }];
}

export default function Telemedicine() {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const isPatient = session?.user?.role === "patient";
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientId: "",
    doctorId: "",
    date: new Date().toISOString().split("T")[0],
    time: "10:00",
    reason: "",
    isVirtual: true,
  });

  const { data: appointments = [], isLoading } = useQuery<appointment[]>({
    queryKey: ["appointments"],
    queryFn: getAppointments,
  });

  const { data: doctorsData } = useQuery({
    queryKey: ["doctors-for-booking"],
    queryFn: getDoctorsList,
  });

  const { data: patientsData } = useQuery({
    queryKey: ["patients-for-booking"],
    queryFn: () => getUsers({ role: "patient", page: 1, limit: 100 }),
    enabled: !isPatient,
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      createAppointment({
        patientId: isPatient ? undefined : form.patientId,
        doctorId: form.doctorId,
        date: form.date,
        time: form.time,
        reason: form.reason,
        isVirtual: form.isVirtual,
      }),
    onSuccess: () => {
      toast.success("Appointment scheduled!");
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setOpen(false);
      setForm({
        patientId: "",
        doctorId: "",
        date: new Date().toISOString().split("T")[0],
        time: "10:00",
        reason: "",
        isVirtual: true,
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateAppointmentStatus({ id, status }),
    onSuccess: () => {
      toast.success("Appointment updated");
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading appointments..." />
      </div>
    );
  }

  const doctors: User[] = doctorsData?.res || [];
  const patients: User[] = patientsData?.res || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Appointments &amp; Telemedicine
          </h1>
          <p className="text-muted-foreground text-sm">
            Schedule in-person consultations or launch instant virtual video
            calls.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus size={16} /> Book Appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Schedule Appointment</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                bookMutation.mutate();
              }}
            >
              {!isPatient && (
                <div className="space-y-1">
                  <Label>Patient</Label>
                  <select
                    required
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    value={form.patientId}
                    onChange={(e) =>
                      setForm({ ...form, patientId: e.target.value })
                    }
                  >
                    <option value="">Select patient...</option>
                    {patients.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <Label>Doctor</Label>
                <select
                  required
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={form.doctorId}
                  onChange={(e) =>
                    setForm({ ...form, doctorId: e.target.value })
                  }
                >
                  <option value="">Select doctor...</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                      {d.specialization ? ` — ${d.specialization}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    required
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Reason for Visit</Label>
                <Input
                  required
                  placeholder="e.g. Follow-up consultation, blood pressure review"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isVirtual}
                  onChange={(e) =>
                    setForm({ ...form, isVirtual: e.target.checked })
                  }
                />
                Virtual Telemedicine Video Call (auto-generates meeting link)
              </label>

              <Button
                type="submit"
                className="w-full"
                disabled={bookMutation.isPending}
              >
                {bookMutation.isPending
                  ? "Scheduling..."
                  : "Confirm Appointment"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="card rounded-xl shadow-sm">
        <CardContent className="pt-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Date &amp; Time</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="text-center">Type</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10 text-muted-foreground italic"
                  >
                    No appointments scheduled yet.
                  </TableCell>
                </TableRow>
              ) : (
                appointments.map((apt) => (
                  <TableRow key={apt._id}>
                    <TableCell className="font-semibold">
                      {apt.patientName || apt.patientId}
                    </TableCell>
                    <TableCell>{apt.doctorName || apt.doctorId}</TableCell>
                    <TableCell className="text-sm">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={13} /> {apt.date} at {apt.time}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {apt.reason}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={apt.isVirtual ? "default" : "outline"}>
                        {apt.isVirtual ? "Telemedicine" : "In-Person"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="capitalize">
                        {apt.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {apt.isVirtual &&
                          apt.meetingUrl &&
                          apt.status !== "cancelled" && (
                            <Button size="sm" asChild className="gap-1">
                              <a
                                href={apt.meetingUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Video size={14} /> Join Call
                              </a>
                            </Button>
                          )}
                        {!isPatient && apt.status === "scheduled" && (
                          <Button
                            size="icon"
                            variant="outline"
                            title="Mark Completed"
                            onClick={() =>
                              statusMutation.mutate({
                                id: apt._id,
                                status: "completed",
                              })
                            }
                          >
                            <Check size={14} />
                          </Button>
                        )}
                        {!isPatient && apt.status !== "cancelled" && (
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Cancel Appointment"
                            onClick={() =>
                              statusMutation.mutate({
                                id: apt._id,
                                status: "cancelled",
                              })
                            }
                          >
                            <X size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
