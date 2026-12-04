import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getPrescriptions,
  createPrescription,
  getMedications,
  getUsers,
} from "@/lib/api";
import type { Medication, Prescription } from "@/types";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Loader from "@/components/global/Loader";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Prescriptions | MedFlow AI" }];
}

export default function PharmacyPrescriptions() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientId: "",
    medicationId: "",
    dosage: "1 tablet twice daily",
    quantity: "1",
    instructions: "",
  });

  const { data: prescriptions = [], isLoading } = useQuery<Prescription[]>({
    queryKey: ["prescriptions"],
    queryFn: () => getPrescriptions(),
  });

  const { data: medications = [] } = useQuery<Medication[]>({
    queryKey: ["medications"],
    queryFn: getMedications,
  });

  const { data: patientsData } = useQuery({
    queryKey: ["patients-list"],
    queryFn: () => getUsers({ role: "patient", page: 1, limit: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createPrescription({
        patientId: form.patientId,
        medicationId: form.medicationId,
        dosage: form.dosage,
        quantity: Number(form.quantity),
        instructions: form.instructions || undefined,
      }),
    onSuccess: () => {
      toast.success("Prescription created");
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      setOpen(false);
      setForm({
        patientId: "",
        medicationId: "",
        dosage: "1 tablet twice daily",
        quantity: "1",
        instructions: "",
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading prescriptions..." />
      </div>
    );
  }

  const patients = patientsData?.res || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Prescriptions
          </h1>
          <p className="text-muted-foreground text-sm">
            Issue and track patient medication prescriptions.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus size={16} /> New Prescription
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Prescription</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
            >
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
              <div className="space-y-1">
                <Label>Medication</Label>
                <select
                  required
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={form.medicationId}
                  onChange={(e) =>
                    setForm({ ...form, medicationId: e.target.value })
                  }
                >
                  <option value="">Select medication...</option>
                  {medications.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} — {m.unitPrice.toLocaleString()} XAF (Stock:{" "}
                      {m.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Dosage</Label>
                  <Input
                    required
                    value={form.dosage}
                    onChange={(e) =>
                      setForm({ ...form, dosage: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Instructions</Label>
                <Textarea
                  placeholder="Take after meals..."
                  value={form.instructions}
                  onChange={(e) =>
                    setForm({ ...form, instructions: e.target.value })
                  }
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending
                  ? "Creating..."
                  : "Issue Prescription"}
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
                <TableHead>Medication</TableHead>
                <TableHead>Dosage</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {prescriptions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10 text-muted-foreground italic"
                  >
                    No prescriptions yet.
                  </TableCell>
                </TableRow>
              ) : (
                prescriptions.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="font-semibold">
                      {p.patientName}
                    </TableCell>
                    <TableCell>{p.medicationName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.dosage}
                    </TableCell>
                    <TableCell className="text-center">{p.quantity}</TableCell>
                    <TableCell>{p.doctorName}</TableCell>
                    <TableCell className="text-right font-bold">
                      {(p.unitPrice * p.quantity).toLocaleString()} XAF
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={
                          p.status === "dispensed" ? "default" : "secondary"
                        }
                        className="capitalize"
                      >
                        {p.status}
                      </Badge>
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
