import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllLabResults, updateLabResult, analyzeLabWithAi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/global/Loader";
import { FlaskConical, CheckCircle2, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function meta() {
  return [{ title: "Lab Results Entry | MedFlow AI" }];
}

export default function LabResultsEntry() {
  const queryClient = useQueryClient();
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const { data: results = [], isLoading } = useQuery<any[]>({
    queryKey: ["all-lab-results"],
    queryFn: getAllLabResults,
  });

  const saveMutation = useMutation({
    mutationFn: ({
      id,
      doctorNotes,
      status,
    }: {
      id: string;
      doctorNotes: string;
      status: string;
    }) => updateLabResult({ id, data: { doctorNotes, status } }),
    onSuccess: () => {
      toast.success("Lab result saved");
      queryClient.invalidateQueries({ queryKey: ["all-lab-results"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const aiMutation = useMutation({
    mutationFn: analyzeLabWithAi,
    onSuccess: () => {
      toast.success("Gemini AI analysis completed!");
      queryClient.invalidateQueries({ queryKey: ["all-lab-results"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader label="Loading lab results..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">
          Lab Results Entry
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter diagnostic findings, review Gemini AI radiology reports, and
          mark tests as finalized.
        </p>
      </div>

      {results.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground italic">
            No lab tests found. Create one under Laboratory → Test Requests.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((r) => {
            const notesValue =
              notesMap[r._id] !== undefined
                ? notesMap[r._id]
                : r.doctorNotes || "";

            return (
              <Card key={r._id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FlaskConical className="size-4 text-primary" />
                      {r.testType} — {r.bodyPart}
                    </CardTitle>
                    <Badge
                      variant={
                        r.status === "reviewed" ? "default" : "secondary"
                      }
                      className="capitalize"
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Patient: {r.patientInfo?.name || r.patient}
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {r.aiAnalysis && (
                    <div className="rounded-lg border bg-muted/40 p-3 text-xs whitespace-pre-wrap">
                      <span className="font-bold block mb-1">
                        AI Radiology Analysis:
                      </span>
                      {r.aiAnalysis}
                    </div>
                  )}
                  <Textarea
                    rows={3}
                    placeholder="Enter lab findings / clinician notes..."
                    value={notesValue}
                    onChange={(e) =>
                      setNotesMap({ ...notesMap, [r._id]: e.target.value })
                    }
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="gap-1"
                      disabled={aiMutation.isPending}
                      onClick={() => aiMutation.mutate(r._id)}
                    >
                      {aiMutation.isPending ? (
                        <Loader2 className="animate-spin size-3.5" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                      Analyze with AI
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saveMutation.isPending}
                      onClick={() =>
                        saveMutation.mutate({
                          id: r._id,
                          doctorNotes: notesValue,
                          status: "analyzed",
                        })
                      }
                    >
                      Save Draft
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1"
                      disabled={saveMutation.isPending}
                      onClick={() =>
                        saveMutation.mutate({
                          id: r._id,
                          doctorNotes: notesValue,
                          status: "reviewed",
                        })
                      }
                    >
                      <CheckCircle2 size={14} /> Mark Reviewed
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
