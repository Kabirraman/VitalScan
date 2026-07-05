"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { HealthScoreGauge } from "./health-score-gauge";
import { KeyMetricsChart } from "./key-metrics-chart";
import { BiomarkerCategories } from "./biomarker-categories";
import { AnalysisPanel } from "./analysis-panel";
import { ChatPanel } from "./chat-panel";
import { api, type ReportDetail } from "@/lib/api";
import { toast } from "sonner";

const FALLBACK_SUGGESTIONS = [
  "Which results should I be most concerned about?",
  "What lifestyle changes would help improve these results?",
  "Should I see a doctor about any of these values?",
];

export function ReportView({ reportId }: { reportId: string }) {
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on reportId change
    setLoading(true);
    api
      .getReport(reportId)
      .then(setReport)
      .catch(() => toast.error("Couldn't load this report."))
      .finally(() => setLoading(false));
  }, [reportId]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-6 print:max-w-none">
      <div>
        <h1 className="font-display text-2xl font-semibold">{report.name}</h1>
        <p className="text-sm text-muted-foreground">
          Analyzed {new Date(report.created_at).toLocaleString()}
          {report.model_used && ` · ${report.model_used}`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
        <HealthScoreGauge score={report.health_score} />
        <div className="lg:col-span-2">
          <KeyMetricsChart biomarkers={report.biomarkers} />
        </div>
      </div>

      <div className="print:hidden">
        <h2 className="font-display text-lg font-semibold mb-3">Biomarkers</h2>
        <BiomarkerCategories grouped={report.grouped_biomarkers} />
      </div>

      {report.analysis && <AnalysisPanel reportId={report.id} analysis={report.analysis} />}

      <div className="print:hidden">
        <ChatPanel
          reportId={report.id}
          initialHistory={(report.chat_history || []).map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }))}
          suggestedQuestions={FALLBACK_SUGGESTIONS}
        />
      </div>
    </div>
  );
}
