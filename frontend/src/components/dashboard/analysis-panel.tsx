"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, Download, Printer, Check } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export function AnalysisPanel({ reportId, analysis }: { reportId: string; analysis: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(analysis);
    setCopied(true);
    toast.success("Analysis copied to clipboard.");
    setTimeout(() => setCopied(false), 1500);
  }

  function handlePrint() {
    window.print();
  }

  function handleDownload() {
    window.open(api.downloadPdfUrl(reportId), "_blank");
  }

  return (
    <Card id="analysis-panel" className="print:shadow-none print:border-none">
      <CardHeader className="flex flex-row items-center justify-between gap-2 print:hidden">
        <CardTitle className="text-base">AI Analysis</CardTitle>
        <div className="flex gap-1.5">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-semibold prose-h3:text-base prose-h4:text-sm prose-p:text-sm prose-li:text-sm prose-blockquote:text-xs prose-blockquote:not-italic prose-blockquote:border-primary">
        <ReactMarkdown>{analysis}</ReactMarkdown>
      </CardContent>
    </Card>
  );
}
