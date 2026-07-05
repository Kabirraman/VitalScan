"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UploadDropzone } from "./upload-dropzone";
import { ProcessingTimeline, type ProcessingStage } from "./processing-timeline";
import { EmptyState } from "./empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";

export function UploadFlow({ onComplete }: { onComplete: (reportId: string) => void }) {
  const [stage, setStage] = useState<ProcessingStage | null>(null);
  const [progress, setProgress] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");

  async function handleFile(file: File) {
    setStage("uploading");
    setProgress(0);
    try {
      const uploadRes = await api.uploadReport(file, gender || undefined, (pct) => setProgress(pct));
      setStage("extracting");
      await new Promise((r) => setTimeout(r, 400)); // brief pause so the stage is perceptible
      setStage("analyzing");
      const analyzeRes = await api.analyzeReport(uploadRes.report_id, {
        patient_name: name || undefined,
        age: age || undefined,
        gender: gender || undefined,
      });
      setStage("generating");
      await new Promise((r) => setTimeout(r, 300));
      setStage("complete");
      toast.success("Report analyzed successfully.");
      void analyzeRes;
      setTimeout(() => onComplete(uploadRes.report_id), 500);
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Something went wrong. Please try again.";
      toast.error(message);
      setStage(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 py-10">
      {!stage && <EmptyState />}

      {stage && <ProcessingTimeline stage={stage} />}

      {!stage && (
        <>
          <Card>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="patient-name">Name (optional)</Label>
                <Input id="patient-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="patient-age">Age (optional)</Label>
                <Input id="patient-age" value={age} onChange={(e) => setAge(e.target.value)} placeholder="35" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Gender (optional)</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="justify-start font-normal">
                      {gender || "Select"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {["Male", "Female", "Other"].map((g) => (
                      <DropdownMenuItem key={g} onClick={() => setGender(g)}>{g}</DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>

          <UploadDropzone onFileSelected={handleFile} uploading={false} progress={progress} />
        </>
      )}

      {stage === "uploading" && (
        <UploadDropzone onFileSelected={() => {}} uploading progress={progress} />
      )}
    </div>
  );
}
