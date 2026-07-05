import { Card, CardContent } from "@/components/ui/card";

function scoreColor(score: number) {
  if (score >= 80) return "var(--status-normal)";
  if (score >= 60) return "var(--status-borderline)";
  return "var(--status-alert)";
}

export function HealthScoreGauge({ score }: { score: number | null }) {
  const value = score ?? 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const color = scoreColor(value);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 pt-5">
        <div className="relative h-36 w-36">
          <svg viewBox="0 0 130 130" className="h-36 w-36 -rotate-90">
            <circle cx="65" cy="65" r={radius} strokeWidth="10" className="stroke-muted" fill="none" />
            {score !== null && (
              <circle
                cx="65"
                cy="65"
                r={radius}
                strokeWidth="10"
                fill="none"
                stroke={color}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 1s ease-out" }}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-semibold">{score ?? "—"}</span>
            <span className="text-xs text-muted-foreground">out of 100</span>
          </div>
        </div>
        <p className="text-center text-sm font-medium">Overall Health Score</p>
        <p className="text-center text-xs text-muted-foreground">
          Informational only — not a medical diagnosis. Always consult a healthcare provider.
        </p>
      </CardContent>
    </Card>
  );
}
