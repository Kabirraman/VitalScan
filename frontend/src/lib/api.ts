import { supabase } from "./supabase";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = body.detail || message;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(res.status, message);
  }
  return res.json();
}

export type Biomarker = {
  key: string;
  label: string;
  value: number;
  unit: string;
  range_low: number;
  range_high: number;
  status: "normal" | "borderline" | "high" | "low";
  category: string;
};

export type ReportSummary = {
  id: string;
  name: string;
  health_score: number | null;
  created_at: string;
  updated_at: string;
};

export type ReportDetail = ReportSummary & {
  report_text: string;
  analysis: string | null;
  model_used: string | null;
  biomarkers: Biomarker[];
  grouped_biomarkers: Record<string, Biomarker[]>;
  chat_history: { role: string; content: string; timestamp: string }[];
};

export type UploadResponse = {
  report_id: string;
  name: string;
  biomarkers: Biomarker[];
  grouped_biomarkers: Record<string, Biomarker[]>;
  health_score: number | null;
};

export const api = {
  async uploadReport(file: File, gender?: string, onProgress?: (pct: number) => void): Promise<UploadResponse> {
    const headers = await authHeaders();
    const form = new FormData();
    form.append("file", file);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = new URL(`${API_BASE}/api/reports/upload`);
      if (gender) url.searchParams.set("gender", gender);
      xhr.open("POST", url.toString());
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v as string));
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          let message = xhr.statusText;
          try {
            message = JSON.parse(xhr.responseText).detail || message;
          } catch {}
          reject(new ApiError(xhr.status, message));
        }
      };
      xhr.onerror = () => reject(new ApiError(0, "Network error while uploading."));
      xhr.send(form);
    });
  },

  async analyzeReport(reportId: string, params?: { patient_name?: string; age?: string; gender?: string }) {
    const headers = await authHeaders();
    const url = new URL(`${API_BASE}/api/reports/${reportId}/analyze`);
    Object.entries(params || {}).forEach(([k, v]) => v && url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { method: "POST", headers });
    return handle<{ analysis: string; model_used: string; suggested_questions: string[] }>(res);
  },

  async listReports(search?: string) {
    const headers = await authHeaders();
    const url = new URL(`${API_BASE}/api/reports`);
    if (search) url.searchParams.set("search", search);
    const res = await fetch(url.toString(), { headers });
    return handle<ReportSummary[]>(res);
  },

  async getReport(reportId: string) {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/reports/${reportId}`, { headers });
    return handle<ReportDetail>(res);
  },

  async deleteReport(reportId: string) {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/reports/${reportId}`, { method: "DELETE", headers });
    return handle<{ deleted: boolean }>(res);
  },

  async renameReport(reportId: string, name: string) {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/reports/${reportId}`, {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    return handle<ReportDetail>(res);
  },

  async chat(reportId: string, message: string) {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ report_id: reportId, message }),
    });
    return handle<{ response: string }>(res);
  },

  async explainTerm(term: string) {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/explain-term`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ term }),
    });
    return handle<{ term: string; explanation: string }>(res);
  },

  async usage() {
    const headers = await authHeaders();
    const res = await fetch(`${API_BASE}/api/usage`, { headers });
    return handle<{ used: number; limit: number; reset_at: string }>(res);
  },

  downloadPdfUrl(reportId: string) {
    return `${API_BASE}/api/reports/${reportId}/pdf`;
  },
};

export { API_BASE };
