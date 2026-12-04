import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getMedications,
  createMedication,
  updateMedicationStock,
} from "@/lib/api";
import type { Medication } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Pill, Plus, AlertTriangle, PackagePlus } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Pharmacy Inventory | MedFlow AI" }];
}

export default function PharmacyInventory() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "Antibiotics",
    stock: "50",
    unit: "pack",
    unitPrice: "2500",
    reorderLevel: "10",
    expiryDate: "",
  });

  const { data: medications = [], isLoading } = useQuery<Medication[]>({
    queryKey: ["medications"],
    queryFn: getMedications,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      createMedication({
        name: form.name,
        sku: form.sku,
        category: form.category,
        stock: Number(form.stock),
        unit: form.unit,
        unitPrice: Number(form.unitPrice),
        reorderLevel: Number(form.reorderLevel),
        expiryDate: form.expiryDate || undefined,
      }),
    onSuccess: () => {
      toast.success("Medication added to inventory");
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      setOpen(false);
      setForm({
        name: "",
        sku: "",
        category: "Antibiotics",
        stock: "50",
        unit: "pack",
        unitPrice: "2500",
        reorderLevel: "10",
        expiryDate: "",
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const restockMutation = useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) =>
      updateMedicationStock({ id, stock }),
    onSuccess: () => {
      toast.success("Stock updated (+20)");
      queryClient.invalidateQueries({ queryKey: ["medications"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading pharmacy inventory..." />
      </div>
    );
  }

  const lowStockCount = medications.filter(
    (m) => m.stock <= m.reorderLevel,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Pharmacy Inventory
          </h1>
          <p className="text-muted-foreground text-sm">
            Track hospital medication stock levels and unit prices in XAF.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus size={16} /> Add Medication
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Medication</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                addMutation.mutate();
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Medication Name</Label>
                  <Input
                    required
                    placeholder="e.g. Amoxicillin 500mg"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>SKU</Label>
                  <Input
                    required
                    placeholder="e.g. AMX-500"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Unit Price (XAF)</Label>
                  <Input
                    type="number"
                    required
                    min={100}
                    value={form.unitPrice}
                    onChange={(e) =>
                      setForm({ ...form, unitPrice: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Initial Stock</Label>
                  <Input
                    type="number"
                    required
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Unit</Label>
                  <Input
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Reorder Alert</Label>
                  <Input
                    type="number"
                    value={form.reorderLevel}
                    onChange={(e) =>
                      setForm({ ...form, reorderLevel: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Expiry Date (Optional)</Label>
                <Input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm({ ...form, expiryDate: e.target.value })
                  }
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={addMutation.isPending}
              >
                {addMutation.isPending ? "Saving..." : "Save Medication"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Medications
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-black flex items-center gap-2">
            <Pill className="text-primary size-5" />
            {medications.length}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-black flex items-center gap-2 text-amber-600">
            <AlertTriangle className="size-5" />
            {lowStockCount}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Inventory Value
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-black">
            {medications
              .reduce((sum, m) => sum + m.stock * m.unitPrice, 0)
              .toLocaleString()}{" "}
            XAF
          </CardContent>
        </Card>
      </div>

      <Card className="card rounded-xl shadow-sm">
        <CardContent className="pt-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medication</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-center">Stock</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {medications.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-10 text-muted-foreground italic"
                  >
                    No medications in inventory yet. Click "Add Medication" to
                    start.
                  </TableCell>
                </TableRow>
              ) : (
                medications.map((med) => {
                  const isLow = med.stock <= med.reorderLevel;
                  return (
                    <TableRow key={med._id}>
                      <TableCell className="font-semibold">{med.name}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {med.sku}
                      </TableCell>
                      <TableCell>{med.category}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={isLow ? "destructive" : "secondary"}
                          className="font-mono"
                        >
                          {med.stock} {med.unit}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {med.unitPrice.toLocaleString()} XAF
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          disabled={restockMutation.isPending}
                          onClick={() =>
                            restockMutation.mutate({
                              id: med._id,
                              stock: med.stock + 20,
                            })
                          }
                        >
                          <PackagePlus size={14} /> +20
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
