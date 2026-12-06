import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { askAiAssistant, runAiTriage, getUsers } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Send, Stethoscope, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "MedFlow AI Assistant | MedFlow AI" }];
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function AiAssistant() {
  const queryClient = useQueryClient();
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm MedFlow AI (powered by Google Gemini). Select a patient for clinical context or ask any question about symptoms, drug interactions, or treatment summaries.",
    },
  ]);

  const [triagePatientId, setTriagePatientId] = useState("");
  const [admissionReason, setAdmissionReason] = useState("");
  const [triageResult, setTriageResult] = useState<any>(null);

  const { data: patientsData } = useQuery({
    queryKey: ["patients-ai"],
    queryFn: () => getUsers({ role: "patient", page: 1, limit: 100 }),
  });

  const chatMutation = useMutation({
    mutationFn: () =>
      askAiAssistant({
        prompt,
        patientId: selectedPatientId || undefined,
      }),
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    },
    onError: (err: any) => {
      toast.error(err.message || "AI request failed");
    },
  });

  const triageMutation = useMutation({
    mutationFn: () =>
      runAiTriage({
        patientId: triagePatientId,
        admissionReason: admissionReason || undefined,
      }),
    onSuccess: (data) => {
      setTriageResult(data.aiAssignment);
      toast.success("AI Triage completed and staff assigned!");
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["patients-ai"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "AI triage failed");
    },
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || chatMutation.isPending) return;
    const text = prompt.trim();
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setPrompt("");
    chatMutation.mutate();
  };

  const patients = patientsData?.res || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
          <Sparkles className="text-primary size-6" /> MedFlow AI Clinical
          Assistant
        </h1>
        <p className="text-sm text-muted-foreground">
          Powered by Google Gemini — clinical Q&amp;A and instant AI patient
          triage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Clinical Chat */}
        <Card className="lg:col-span-7 card rounded-xl shadow-sm flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Clinical Decision Support</CardTitle>
            <CardDescription>
              Optionally attach a patient&apos;s medical history for tailored
              insights.
            </CardDescription>
            <div className="pt-2">
              <select
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
              >
                <option value="">General clinical question (no patient)</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    Patient Context: {p.name} ({p.age || "?"} yrs,{" "}
                    {p.bloodgroup || "N/A"})
                  </option>
                ))}
              </select>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-3.5 text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground ml-8"
                      : "bg-muted/60 border mr-6"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {chatMutation.isPending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground p-2">
                  <Loader2 className="animate-spin size-4" /> Gemini is
                  thinking...
                </div>
              )}
            </div>

            <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
              <Textarea
                rows={2}
                placeholder="Ask about symptoms, drug interactions, dosage guidance..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={chatMutation.isPending || !prompt.trim()}
                className="gap-2 sm:self-end"
              >
                <Send size={15} /> Ask AI
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* RIGHT: Instant AI Triage */}
        <Card className="lg:col-span-5 card rounded-xl shadow-sm h-min">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Stethoscope className="size-5 text-primary" /> Instant AI Triage
            </CardTitle>
            <CardDescription>
              Automatically match a patient to the best available doctor and
              nurse using Gemini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                triageMutation.mutate();
              }}
            >
              <div className="space-y-1">
                <Label>Select Patient</Label>
                <select
                  required
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={triagePatientId}
                  onChange={(e) => setTriagePatientId(e.target.value)}
                >
                  <option value="">Choose patient...</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Symptoms / Admission Reason</Label>
                <Input
                  placeholder="e.g. Severe chest pain, high fever, fracture..."
                  value={admissionReason}
                  onChange={(e) => setAdmissionReason(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-full gap-2"
                disabled={triageMutation.isPending || !triagePatientId}
              >
                {triageMutation.isPending ? (
                  <Loader2 className="animate-spin size-4" />
                ) : (
                  <Sparkles size={15} />
                )}
                {triageMutation.isPending
                  ? "Running Gemini Triage..."
                  : "Run AI Triage & Assign Staff"}
              </Button>
            </form>

            {triageResult && (
              <div className="rounded-xl border bg-muted/40 p-4 space-y-2 text-sm">
                <div className="flex flex-wrap gap-2">
                  <Badge>Doctor: {triageResult.doctorName}</Badge>
                  <Badge variant="secondary">
                    Nurse: {triageResult.nurseName}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong>Clinical Reasoning:</strong> {triageResult.reasoning}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
