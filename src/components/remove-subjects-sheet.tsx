"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { submitTeamRequest } from "@/app/actions";
import { RemoveSubjectFields, controlClass, Field } from "@/components/fields";
import { recordSubmission } from "@/components/form-feedback";
import type { PendingSubject } from "@/lib/sheet-tables";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-[#070E1C]/80 sm:items-center sm:justify-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[100dvh] w-full flex-col rounded-t-2xl border border-[#5A7190] bg-[#111C33] shadow-[0_-16px_48px_rgba(0,0,0,0.45)] sm:max-h-[min(100dvh-2rem,40rem)] sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#5A7190] px-4 py-3">
          <h3 className="text-lg font-semibold text-[#F1F5F9]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center rounded-full border border-[#5A7190] px-3 text-base font-semibold text-[#F1F5F9]"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function RemoveSubjectsSheet({
  row,
  today,
  onClose,
}: {
  row: PendingSubject;
  today: string;
  onClose: () => void;
}) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await submitTeamRequest(null, new FormData(event.currentTarget));
    setBusy(false);
    if (result.status === "success") {
      recordSubmission("Remove subjects", row.address);
      setDone(true);
      return;
    }
    setError(result.message);
  }

  return (
    <Sheet title="Remove subjects" onClose={onClose}>
      {done ? (
        <div className="px-4 py-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="text-base text-[#F1F5F9]" role="status">
            Request sent. The team has the request for {row.address}.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-4 text-base font-semibold text-[#F8FAFC]"
          >
            Close
          </button>
        </div>
      ) : (
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
          <input type="hidden" name="form" value="remove-subjects" />
          <input type="hidden" name="property" value={row.address} />
          <input type="hidden" name="agent" value={row.agent} />
          <input type="hidden" name="subject_removal_date" value={row.subjectRemovalDate} />
          <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto px-4 py-4">
            <p className="text-base font-semibold break-words text-[#F1F5F9]">{row.address}</p>
            <p className="text-base text-[#CBD5E1]">
              {row.agent || "Agent not set"}
              {row.subjectRemovalDate ? ` · Subject removal ${row.subjectRemovalDate}` : ""}
            </p>
            <RemoveSubjectFields today={today} />
            <Field label="Notes">
              <textarea name="notes" rows={3} placeholder="Optional" className={`${controlClass} h-auto py-2`} />
            </Field>
            {error ? (
              <p className="rounded-xl bg-[#3F1515] px-3 py-2 text-base text-[#FECACA]" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <div className="border-t border-[#5A7190] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-4 text-base font-semibold text-[#F8FAFC] disabled:opacity-60"
            >
              {busy ? "Sending…" : "Submit"}
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
