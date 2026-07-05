import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RangeBar } from "./range-bar";
import { TermExplainer } from "./term-explainer";
import type { Biomarker } from "@/lib/api";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<Biomarker["status"], string> = {
  normal: "Normal",
  borderline: "Borderline",
  high: "High",
  low: "Low",
};

const STATUS_BADGE_VARIANT: Record<Biomarker["status"], "normal" | "borderline" | "alert"> = {
  normal: "normal",
  borderline: "borderline",
  high: "alert",
  low: "alert",
};

export function BiomarkerCard({ biomarker }: { biomarker: Biomarker }) {
  return (
    <Card className="p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h4 className="text-sm font-medium">{biomarker.label}</h4>
          <TermExplainer term={biomarker.label} />
        </div>
        <Badge variant={STATUS_BADGE_VARIANT[biomarker.status]}>{STATUS_LABEL[biomarker.status]}</Badge>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-display text-2xl font-semibold",
            biomarker.status === "normal" && "text-[var(--status-normal)]",
            biomarker.status === "borderline" && "text-[var(--status-borderline)]",
            (biomarker.status === "high" || biomarker.status === "low") && "text-[var(--status-alert)]"
          )}
        >
          {biomarker.value}
        </span>
        <span className="text-xs text-muted-foreground">{biomarker.unit}</span>
      </div>

      <RangeBar biomarker={biomarker} />
      <p className="text-xs text-muted-foreground">
        Reference: {biomarker.range_low}–{biomarker.range_high} {biomarker.unit}
      </p>
    </Card>
  );
}
