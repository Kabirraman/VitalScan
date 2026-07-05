"use client";

import { useEffect, useState } from "react";
import { FileText, MoreVertical, Pencil, Search, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { api, type ReportSummary } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ReportSidebar({
  activeReportId,
  onSelect,
  onNew,
  refreshKey,
}: {
  activeReportId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  refreshKey: number;
}) {
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [search, setSearch] = useState("");
  const [renaming, setRenaming] = useState<ReportSummary | null>(null);
  const [newName, setNewName] = useState("");
  const [deleting, setDeleting] = useState<ReportSummary | null>(null);

  async function load(q?: string) {
    try {
      const data = await api.listReports(q);
      setReports(data);
    } catch {
      toast.error("Couldn't load report history.");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount/refresh
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  useEffect(() => {
    const t = setTimeout(() => load(search || undefined), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function confirmRename() {
    if (!renaming || !newName.trim()) return;
    try {
      await api.renameReport(renaming.id, newName.trim());
      toast.success("Report renamed.");
      setRenaming(null);
      load(search || undefined);
    } catch {
      toast.error("Rename failed.");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.deleteReport(deleting.id);
      toast.success("Report deleted.");
      if (activeReportId === deleting.id) onNew();
      setDeleting(null);
      load(search || undefined);
    } catch {
      toast.error("Delete failed.");
    }
  }

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col gap-3 border-r border-border bg-card p-4">
      <Button onClick={onNew} className="w-full justify-start gap-2">
        <Plus className="h-4 w-4" /> New Upload
      </Button>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search reports…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-1">
        {reports === null &&
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}

        {reports?.length === 0 && (
          <p className="mt-6 text-center text-xs text-muted-foreground">No reports yet.</p>
        )}

        {reports?.map((r) => (
          <div
            key={r.id}
            className={cn(
              "group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors",
              activeReportId === r.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"
            )}
            onClick={() => onSelect(r.id)}
          >
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{r.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {new Date(r.created_at).toLocaleDateString()}
                {r.health_score !== null && ` · Score ${r.health_score}`}
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  onClick={(e) => e.stopPropagation()}
                  className="opacity-0 group-hover:opacity-100 rounded p-1 hover:bg-background transition-opacity"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenaming(r);
                    setNewName(r.name);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" /> Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleting(r);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>

      <Dialog open={!!renaming} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename report</DialogTitle>
          </DialogHeader>
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenaming(null)}>Cancel</Button>
            <Button onClick={confirmRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &quot;{deleting?.name}&quot;?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This action can&apos;t be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
