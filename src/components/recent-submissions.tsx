"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

const KEY = "areg-recent-submissions";
const EVENT = "areg-submissions";

export type RecentSubmission = {
  title: string;
  detail: string;
  at: string;
};

export function rememberSubmission(title: string, detail: string) {
  if (typeof window === "undefined") return;
  const current = readSubmissions();
  const next = [{ title, detail, at: new Date().toISOString() }, ...current].slice(0, 6);
  sessionStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

function readSubmissions(): RecentSubmission[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as RecentSubmission[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function whenLabel(iso: string): string {
  const time = new Date(iso);
  if (Number.isNaN(time.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    hour: "numeric",
    minute: "2-digit",
  }).format(time);
}

export function RecentSubmissions() {
  const [items, setItems] = useState<RecentSubmission[]>([]);

  useEffect(() => {
    const refresh = () => setItems(readSubmissions());
    refresh();
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!items.length) return null;

  return (
    <section className="rounded-2xl border border-[#5A7190] bg-[#111C33] p-4 shadow-[0_1px_2px_rgba(28,28,28,0.04)] sm:p-5">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex size-11 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
          <CheckCircle2 className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#F1F5F9]">Sent this session</h2>
          <p className="text-xs text-[#CBD5E1]">Only requests you submitted in this browser. The sheet still has the full history.</p>
        </div>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={`${item.at}-${item.title}`} className="flex items-baseline justify-between gap-3 rounded-xl bg-[#16233F] px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#F1F5F9]">{item.title}</p>
              {item.detail ? <p className="truncate text-xs text-[#CBD5E1]">{item.detail}</p> : null}
            </div>
            <span className="shrink-0 text-xs text-[#CBD5E1]">{whenLabel(item.at)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
