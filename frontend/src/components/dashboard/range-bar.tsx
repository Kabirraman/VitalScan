import { cn } from "@/lib/utils";
import type { Biomarker } from "@/lib/api";

const STATUS_STYLES: Record<Biomarker["status"], { dot: string; text: string }> = {
  normal: { dot: "bg-[var(--status-normal)]", text: "text-[var(--status-normal)]" },
  borderline: { dot: "bg-[var(--status-borderline)]", text: "text-[var(--status-borderline)]" },
  high: { dot: "bg-[var(--status-alert)]", text: "text-[var(--status-alert)]" },
  low: { dot: "bg-[var(--status-alert)]", text: "text-[var(--status-alert)]" },
};

export function RangeBar({ biomarker }: { biomarker: Biomarker }) {
  const { value, range_low, range_high } = biomarker;
  const span = Math.max(range_high - range_low, 0.0001);
  const padding = span * 0.4;
  const min = range_low - padding;
  const max = range_high + padding;
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100));

  const style = STATUS_STYLES[biomarker.status];

  return (
    <div className="w-full">
      <div className="relative h-2 w-full rounded-full bg-muted">
        <div
          className="absolute h-2 rounded-full bg-[var(--status-normal-bg)]"
          style={{ left: `${pct(range_low)}%`, width: `${pct(range_high) - pct(range_low)}%` }}
        />
        <div
          className={cn("absolute -top-1 h-4 w-1.5 rounded-full", style.dot)}
          style={{ left: `calc(${pct(value)}% - 3px)` }}
          title={`${value} ${biomarker.unit}`}
        />
      </div>
    </div>
  );
}
