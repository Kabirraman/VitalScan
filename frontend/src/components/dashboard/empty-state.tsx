import { PulseLineHero } from "@/components/brand-mark";

export function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border py-20 text-center px-6">
      <PulseLineHero className="w-64 h-16 opacity-70" />
      <h2 className="font-display text-xl font-semibold">Upload your blood report to begin</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Drop a PDF lab report below and VitalScan AI will extract your biomarkers, chart the
        important ones, and generate a plain-language health summary in seconds.
      </p>
    </div>
  );
}
