"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { rememberSubmission } from "@/components/recent-submissions";

export const CloseFormContext = createContext<(() => void) | null>(null);

type ToastDetail = { message: string; tone: "ok" | "error" };

export function notify(message: string, tone: ToastDetail["tone"]) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>("areg-toast", { detail: { message, tone } }));
}

export function recordSubmission(title: string, detail = "") {
  rememberSubmission(title, detail);
  notify(title === "Request sent." ? "Request sent." : `${title} sent.`, "ok");
}

export function ToastHost() {
  const [toast, setToast] = useState<ToastDetail | null>(null);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      if (!detail?.message) return;
      setToast(detail);
      window.setTimeout(() => setToast((current) => (current === detail ? null : current)), 3200);
    }
    window.addEventListener("areg-toast", onToast);
    return () => window.removeEventListener("areg-toast", onToast);
  }, []);

  if (!toast) return null;
  return (
    <div
      role="status"
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[70] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border px-4 py-3 text-base font-medium shadow-[0_12px_40px_rgba(0,0,0,0.4)] ${toast.tone === "error" ? "border-[#FECACA] bg-[#5C1A1A] text-[#FECACA]" : "border-[#5A7190] bg-[#16233F] text-[#F1F5F9]"}`}
    >
      {toast.message}
    </div>
  );
}

export function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="sticky bottom-0 z-10 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-base font-semibold text-white shadow-[0_0_0_12px_#111C33] transition hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1222] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {pending ? "Sending…" : "Submit"}
    </button>
  );
}

export function SuccessState({
  message,
  onAnother,
}: {
  message: string;
  onAnother: () => void;
}) {
  const close = useContext(CloseFormContext);
  return (
    <div className="flex flex-col items-center px-2 py-12 text-center" role="status">
      <span className="flex size-16 items-center justify-center rounded-full bg-[#16233F] text-[#F1F5F9] ring-8 ring-[#e8eef6]">
        <Check className="size-7" strokeWidth={2.4} aria-hidden />
      </span>
      <p className="mt-5 text-2xl font-light tracking-tight text-[#F1F5F9]">{message}</p>
      <p className="mt-1 text-sm text-[#CBD5E1]">The team has the request.</p>
      <div className="mt-8 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={onAnother}
          className="inline-flex h-12 items-center justify-center rounded-xl bg-[#1D4ED8] px-5 text-base font-semibold text-white transition hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD]"
        >
          Submit another
        </button>
        {close ? (
          <button
            type="button"
            onClick={close}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-[#5A7190] px-5 text-sm font-semibold text-[#F1F5F9] hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD]"
          >
            Close
          </button>
        ) : null}
      </div>
    </div>
  );
}
