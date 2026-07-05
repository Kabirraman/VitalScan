"use client";

import { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { FileUp, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

export function UploadDropzone({
  onFileSelected,
  uploading,
  progress,
}: {
  onFileSelected: (file: File) => void;
  uploading: boolean;
  progress: number;
}) {
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      setError(null);
      if (rejected.length > 0) {
        setError(rejected[0].errors[0]?.message || "File not accepted.");
        return;
      }
      if (accepted[0]) onFileSelected(accepted[0]);
    },
    [onFileSelected]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: 20 * 1024 * 1024,
    disabled: uploading,
  });

  return (
    <div className="flex flex-col gap-2">
      <div
        {...getRootProps()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-card px-6 py-10 text-center transition-colors",
          isDragActive && "border-primary bg-accent",
          uploading && "cursor-not-allowed opacity-70"
        )}
      >
        <input {...getInputProps()} />
        {uploading ? <FileUp className="h-8 w-8 text-primary animate-pulse" /> : <UploadCloud className="h-8 w-8 text-primary" />}
        <div>
          <p className="text-sm font-medium">
            {isDragActive ? "Drop your PDF here" : "Drag & drop your blood report PDF"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">or click to browse · up to 20MB · 50 pages max</p>
        </div>
      </div>
      {uploading && (
        <div className="flex items-center gap-2">
          <Progress value={progress} className="flex-1" />
          <span className="text-xs tabular-nums text-muted-foreground w-9 text-right">{progress}%</span>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
