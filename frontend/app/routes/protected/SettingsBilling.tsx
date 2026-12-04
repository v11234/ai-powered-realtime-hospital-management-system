import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getHospitalSettings, updateHospitalSettings } from "@/lib/api";
import type { HospitalSettings } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/global/Loader";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Billing Settings | MedFlow AI" }];
}

export default function SettingsBilling() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<HospitalSettings>({
    queryKey: ["hospital-settings"],
    queryFn: getHospitalSettings,
  });

  const [fees, setFees] = useState({
    consultationFee: "10000",
    xrayFee: "15000",
    labTestFee: "5000",
  });

  useEffect(() => {
    if (data) {
      setFees({
        consultationFee: String(data.consultationFee ?? 10000),
        xrayFee: String(data.xrayFee ?? 15000),
        labTestFee: String(data.labTestFee ?? 5000),
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateHospitalSettings({
        consultationFee: Number(fees.consultationFee),
        xrayFee: Number(fees.xrayFee),
        labTestFee: Number(fees.labTestFee),
      }),
    onSuccess: () => {
      toast.success("Billing fees updated");
      queryClient.invalidateQueries({ queryKey: ["hospital-settings"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading billing settings..." />
      </div>
    );
  }

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/invoices/webhook/fapshi`
      : "/api/invoices/webhook/fapshi";

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Billing Settings</h1>
        <p className="text-muted-foreground text-sm">
          Manage standard XAF service fees and Fapshi Mobile Money gateway
          status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Fapshi Payment Gateway (Cameroon)</CardTitle>
              <CardDescription>
                MTN Mobile Money &amp; Orange Money in XAF (FCFA)
              </CardDescription>
            </div>
            {data?.fapshiConfigured ? (
              <Badge className="gap-1 bg-emerald-100 text-emerald-700 border-emerald-200">
                <CheckCircle2 size={12} /> Connected ({data.fapshiEnv})
              </Badge>
            ) : (
              <Badge variant="destructive" className="gap-1">
                <AlertCircle size={12} /> Missing API Keys
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            Webhook endpoint to paste in your Fapshi dashboard:
          </p>
          <code className="block rounded-md border bg-muted p-2.5 text-xs break-all">
            {webhookUrl}
          </code>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Standard Service Tariffs (XAF)</CardTitle>
          <CardDescription>
            Default charges applied for hospital services.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Consultation Fee (XAF)</Label>
                <Input
                  type="number"
                  min={100}
                  value={fees.consultationFee}
                  onChange={(e) =>
                    setFees({ ...fees, consultationFee: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>X-Ray Analysis (XAF)</Label>
                <Input
                  type="number"
                  min={100}
                  value={fees.xrayFee}
                  onChange={(e) =>
                    setFees({ ...fees, xrayFee: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Lab Test Fee (XAF)</Label>
                <Input
                  type="number"
                  min={100}
                  value={fees.labTestFee}
                  onChange={(e) =>
                    setFees({ ...fees, labTestFee: e.target.value })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Save Tariffs"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
