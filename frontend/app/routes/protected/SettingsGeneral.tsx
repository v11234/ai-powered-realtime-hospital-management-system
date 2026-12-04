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
import Loader from "@/components/global/Loader";
import { toast } from "sonner";

export function meta() {
  return [{ title: "General Settings | MedFlow AI" }];
}

export default function SettingsGeneral() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<HospitalSettings>({
    queryKey: ["hospital-settings"],
    queryFn: getHospitalSettings,
  });

  const [form, setForm] = useState({
    hospitalName: "",
    tagline: "",
    address: "",
    phone: "",
    email: "",
    currency: "XAF",
  });

  useEffect(() => {
    if (data) {
      setForm({
        hospitalName: data.hospitalName || "",
        tagline: data.tagline || "",
        address: data.address || "",
        phone: data.phone || "",
        email: data.email || "",
        currency: data.currency || "XAF",
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => updateHospitalSettings(form),
    onSuccess: () => {
      toast.success("Hospital settings saved");
      queryClient.invalidateQueries({ queryKey: ["hospital-settings"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading settings..." />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">General Settings</h1>
        <p className="text-muted-foreground text-sm">
          Configure your hospital identity, location, and default currency.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hospital Profile</CardTitle>
          <CardDescription>
            Displayed on invoices and administrative reports.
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
            <div className="space-y-1">
              <Label>Hospital Name</Label>
              <Input
                value={form.hospitalName}
                onChange={(e) =>
                  setForm({ ...form, hospitalName: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Tagline</Label>
              <Input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Contact Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Currency</Label>
                <Input
                  value={form.currency}
                  onChange={(e) =>
                    setForm({ ...form, currency: e.target.value })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
