import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPrescriptions, dispensePrescription } from "@/lib/api";
import type { Prescription } from "@/types";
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
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/global/Loader";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Dispense Medications | MedFlow AI" }];
}

export default function PharmacyDispense() {
  const queryClient = useQueryClient();

  const { data: pending = [], isLoading } = useQuery<Prescription[]>({
    queryKey: ["prescriptions", "pending"],
    queryFn: () => getPrescriptions("pending"),
  });

  const dispenseMutation = useMutation({
    mutationFn: dispensePrescription,
    onSuccess: () => {
      toast.success(
        "Medication dispensed! Inventory updated and XAF charge added to invoice.",
      );
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      queryClient.invalidateQueries({ queryKey: ["medications"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading pending prescriptions..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Dispense Counter
        </h1>
        <p className="text-muted-foreground text-sm">
          Dispensing deducts stock from pharmacy inventory and automatically adds
          the XAF cost to the patient&apos;s active invoice.
        </p>
      </div>

      <Card className="card rounded-xl shadow-sm">
        <CardContent className="pt-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Medication</TableHead>
                <TableHead>Dosage & Instructions</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead className="text-right">Charge (XAF)</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pending.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-10 text-muted-foreground italic"
                  >
                    No pending prescriptions waiting to be dispensed.
                  </TableCell>
                </TableRow>
              ) : (
                pending.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="font-semibold">
                      {p.patientName}
                    </TableCell>
                    <TableCell>{p.medicationName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.dosage}
                      {p.instructions ? ` — ${p.instructions}` : ""}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{p.quantity}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {(p.unitPrice * p.quantity).toLocaleString()} XAF
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        className="gap-1"
                        disabled={dispenseMutation.isPending}
                        onClick={() => dispenseMutation.mutate(p._id)}
                      >
                        <CheckCircle2 size={14} /> Dispense
                      </Button>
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
