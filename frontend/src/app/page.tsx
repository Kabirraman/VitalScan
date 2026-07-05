"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AppHeader } from "@/components/dashboard/app-header";
import { ReportSidebar } from "@/components/dashboard/report-sidebar";
import { UploadFlow } from "@/components/dashboard/upload-flow";
import { ReportView } from "@/components/dashboard/report-view";
import { useAuth } from "@/context/auth-context";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <div className="print:hidden">
        <AppHeader onMenuClick={() => setSidebarOpen((s) => !s)} />
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className={`${sidebarOpen ? "block" : "hidden"} md:block absolute md:static z-20 h-[calc(100vh-4rem)] print:hidden`}>
          <ReportSidebar
            activeReportId={activeReportId}
            onSelect={(id) => {
              setActiveReportId(id);
              setSidebarOpen(false);
            }}
            onNew={() => {
              setActiveReportId(null);
              setSidebarOpen(false);
            }}
            refreshKey={refreshKey}
          />
        </div>
        <main className="flex flex-1 flex-col overflow-y-auto px-4 md:px-8">
          {activeReportId ? (
            <ReportView key={activeReportId} reportId={activeReportId} />
          ) : (
            <UploadFlow
              onComplete={(id) => {
                setActiveReportId(id);
                setRefreshKey((k) => k + 1);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
