"use client";

import { useState } from "react";
import { Info, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api } from "@/lib/api";

export function TermExplainer({ term }: { term: string }) {
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next && !explanation && !loading) {
      setLoading(true);
      try {
        const res = await api.explainTerm(term);
        setExplanation(res.explanation);
      } catch {
        setExplanation("Couldn't load an explanation right now. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`What is ${term}?`}
          className="inline-flex text-muted-foreground hover:text-primary transition-colors"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="text-sm">
        <p className="mb-1 font-medium">{term}</p>
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Explaining…
          </div>
        ) : (
          <p className="text-muted-foreground">{explanation}</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
