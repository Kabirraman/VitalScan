import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProcessingStage = "uploading" | "extracting" | "analyzing" | "generating" | "complete";

const STAGES: { key: ProcessingStage; label: string }[] = [
  { key: "uploading", label: "Uploading" },
  { key: "extracting", label: "Extracting Text" },
  { key: "analyzing", label: "AI Analysis" },
  { key: "generating", label: "Generating Report" },
  { key: "complete", label: "Complete" },
];

export function ProcessingTimeline({ stage }: { stage: ProcessingStage }) {
  const currentIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
      {STAGES.map((s, i) => {
        const done = i < currentIndex || stage === "complete";
        const active = i === currentIndex && stage !== "complete";
        return (
          <div key={s.key} className="flex flex-1 items-center">
            <div className="flex flex-col items-center gap-1.5 flex-1">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-medium transition-colors",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && "border-primary text-primary",
                  !done && !active && "border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : active ? <Loader2 className="h-4 w-4 animate-spin" /> : i + 1}
              </div>
              <span className={cn("text-[11px] text-center", (done || active) ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
              </span>
            </div>
            {i < STAGES.length - 1 && (
              <div className={cn("h-0.5 flex-1 -mt-5", done ? "bg-primary" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}
