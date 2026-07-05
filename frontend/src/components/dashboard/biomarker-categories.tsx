"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BiomarkerCard } from "./biomarker-card";
import type { Biomarker } from "@/lib/api";

export function BiomarkerCategories({ grouped }: { grouped: Record<string, Biomarker[]> }) {
  const categories = Object.keys(grouped);
  if (categories.length === 0) return null;

  return (
    <Tabs defaultValue={categories[0]}>
      <TabsList className="flex-wrap h-auto">
        {categories.map((c) => (
          <TabsTrigger key={c} value={c}>
            {c}
            <span className="ml-1.5 text-[10px] text-muted-foreground">({grouped[c].length})</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {categories.map((c) => (
        <TabsContent key={c} value={c}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {grouped[c].map((b) => (
              <BiomarkerCard key={b.key} biomarker={b} />
            ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
