"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Biomarker } from "@/lib/api";

const STATUS_COLOR: Record<Biomarker["status"], string> = {
  normal: "var(--status-normal)",
  borderline: "var(--status-borderline)",
  high: "var(--status-alert)",
  low: "var(--status-alert)",
};

const PRIORITY_KEYS = [
  "hemoglobin", "glucose_fasting", "hba1c", "total_cholesterol",
  "ldl", "hdl", "creatinine", "alt",
];

export function KeyMetricsChart({ biomarkers }: { biomarkers: Biomarker[] }) {
  const selected = PRIORITY_KEYS.map((k) => biomarkers.find((b) => b.key === k)).filter(Boolean) as Biomarker[];
  if (selected.length === 0) return null;

  const data = selected.map((b) => ({
    name: b.label,
    percentOfHigh: Math.round((b.value / (b.range_high || b.value || 1)) * 100),
    status: b.status,
    value: b.value,
    unit: b.unit,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Key Parameters</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
            <XAxis type="number" tick={{ fontSize: 11 }} unit="%" stroke="var(--muted-foreground)" />
            <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              formatter={(_, __, item) => {
                const p = item.payload as (typeof data)[number];
                return [`${p.value} ${p.unit}`, "Value"];
              }}
            />
            <Bar dataKey="percentOfHigh" radius={[0, 6, 6, 0]} barSize={18}>
              {data.map((d, i) => (
                <Cell key={i} fill={STATUS_COLOR[d.status as Biomarker["status"]]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Bars show each value as a % of its upper reference bound — 100% marks the top of normal range.
        </p>
      </CardContent>
    </Card>
  );
}
