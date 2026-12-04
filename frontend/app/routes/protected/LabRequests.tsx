import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllLabResults, createLabResult, getUsers } from "@/lib/api";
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
import { Plus } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Lab Test Requests | MedFlow AI" }];
}

export default function LabRequests() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientId: "",
    testType: "Blood Test",
    bodyPart: "Full Blood Count",
    imageUrl: "",
  });

  const { data: results = [], isLoading } = useQuery<any[]>({
    queryKey: ["all-lab-results"],
    queryFn: getAllLabResults,
  });

  const { data: patientsData } = useQuery({
    queryKey: ["patients-list"],
    queryFn: () => getUsers({ role: "patient", page: 1, limit: 100 }),
  });

  const requestMutation = useMutation({
    mutationFn: () =>
      createLabResult({
        patientId: form.patientId,
        testType: form.testType,
        bodyPart: form.bodyPart,
        imageUrl:
          form.imageUrl ||
          "https://placehold.co/600x400?text=Lab+Test+Request",
      }),
    onSuccess: () => {
      toast.success("Lab test request submitted");
      queryClient.invalidateQueries({ queryKey: ["all-lab-results"] });
      setOpen(false);
      setForm({
        patientId: "",
        testType: "Blood Test",
        bodyPart: "Full Blood Count",
        imageUrl: "",
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading lab requests..." />
      </div>
    );
  }

  const patients = patientsData?.res || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Laboratory Requests
          </h1>
          <p className="text-muted-foreground text-sm">
            Order diagnostic tests (Blood, Malaria RDT, Urinalysis, X-Ray) for
            patients.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus size={16} /> New Lab Request
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Request Diagnostic Test</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                requestMutation.mutate();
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
                <Label>Test Type</Label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={form.testType}
                  onChange={(e) =>
                    setForm({ ...form, testType: e.target.value })
                  }
                >
                  <option value="Blood Test">Blood Test</option>
                  <option value="Malaria RDT">Malaria RDT</option>
                  <option value="Urinalysis">Urinalysis</option>
                  <option value="X-Ray">X-Ray</option>
                  <option value="Ultrasound">Ultrasound</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Target / Panel</Label>
                <Input
                  required
                  placeholder="e.g. Chest, Full Blood Count, Fasting Glucose"
                  value={form.bodyPart}
                  onChange={(e) =>
                    setForm({ ...form, bodyPart: e.target.value })
                  }
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={requestMutation.isPending}
              >
                {requestMutation.isPending
                  ? "Submitting..."
                  : "Submit Lab Request"}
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
                <TableHead>Test Type</TableHead>
                <TableHead>Target / Panel</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-10 text-muted-foreground italic"
                  >
                    No lab requests yet.
                  </TableCell>
                </TableRow>
              ) : (
                results.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell className="font-semibold">
                      {r.patientInfo?.name || r.patient}
                    </TableCell>
                    <TableCell>{r.testType}</TableCell>
                    <TableCell>{r.bodyPart}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={
                          r.status === "reviewed"
                            ? "default"
                            : r.status === "analyzed"
                              ? "secondary"
                              : "outline"
                        }
                        className="capitalize"
                      >
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {r.createdAt
                        ? new Date(r.createdAt).toLocaleDateString()
                        : "---"}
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
