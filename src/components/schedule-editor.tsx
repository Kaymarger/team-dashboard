"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, Pencil, Plane, Plus, Trash2 } from "lucide-react";
import { agents } from "@/config/agents";
import {
  removeImportantDate,
  removeVacation,
  saveImportantDate,
  saveVacation,
} from "@/app/schedule-actions";
import { notify } from "@/components/form-feedback";
import { StatusPill } from "@/components/readouts";
import {
  countdownLabel,
  formatDateRange,
  type AwayAgent,
  type ImportantDate,
} from "@/lib/sheet-tables";

const fieldClass =
  "h-12 w-full min-w-0 rounded-xl border border-[#5A7190] bg-[#0A1222] px-3 text-base text-[#F1F5F9] outline-none [color-scheme:dark] placeholder:text-[#94A3B8] focus-visible:border-[#93C5FD] focus-visible:ring-2 focus-visible:ring-[#93C5FD]";

function matches(query: string, parts: string[]) {
  const q = query.trim().toLowerCase();
  return !q || parts.join(" ").toLowerCase().includes(q);
}

export function EditableDates({
  dates,
  today,
  query = "",
}: {
  dates: ImportantDate[];
  today: string;
  query?: string;
}) {
  const [rows, setRows] = useState(dates);
  const [sourceDates, setSourceDates] = useState(dates);
  const [editing, setEditing] = useState<ImportantDate | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<ImportantDate | null>(null);
  const [busy, setBusy] = useState(false);

  if (dates !== sourceDates) {
    setSourceDates(dates);
    setRows(dates);
  }

  const shown = rows
    .filter((item) => item.when !== "past")
    .filter((item) => matches(query, [item.title, item.notes, item.date, item.addedBy]));

  async function save(
    draft: { date: string; title: string; notes: string; addedBy: string },
    current: ImportantDate | null,
  ) {
    const previous = rows;
    setBusy(true);
    const optimistic: ImportantDate = {
      date: draft.date,
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      addedBy: draft.addedBy,
      sortKey: draft.date,
      when: draft.date >= today ? "upcoming" : "past",
      sheetRow: current?.sheetRow ?? 0,
    };
    setRows((items) =>
      current ? items.map((item) => (item.sheetRow === current.sheetRow ? optimistic : item)) : [optimistic, ...items],
    );
    const result = await saveImportantDate({
      sheetRow: current?.sheetRow ?? 0,
      date: draft.date,
      title: draft.title,
      notes: draft.notes,
      addedBy: draft.addedBy,
      originalDate: current?.date ?? "",
      originalTitle: current?.title ?? "",
    });
    setBusy(false);
    if (!result.ok) {
      setRows(previous);
      notify(result.message, "error");
      return;
    }
    setRows((items) =>
      items.map((item) =>
        item.date === optimistic.date && item.title === optimistic.title && item.sheetRow === optimistic.sheetRow
          ? { ...item, sheetRow: result.sheetRow || item.sheetRow }
          : item,
      ),
    );
    setEditing(null);
    setAdding(false);
    notify(result.message, "ok");
  }

  async function remove(current: ImportantDate) {
    const previous = rows;
    setBusy(true);
    setRows((items) =>
      items
        .filter((item) => item.sheetRow !== current.sheetRow)
        .map((item) =>
          item.sheetRow > current.sheetRow ? { ...item, sheetRow: item.sheetRow - 1 } : item,
        ),
    );
    const result = await removeImportantDate({
      sheetRow: current.sheetRow,
      originalDate: current.date,
      originalTitle: current.title,
    });
    setBusy(false);
    setConfirming(null);
    if (!result.ok) {
      setRows(previous);
      notify(result.message, "error");
      return;
    }
    notify(result.message, "ok");
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setEditing(null);
          }}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1D4ED8] px-4 text-base font-semibold text-[#F8FAFC] transition hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C33]"
        >
          <Plus className="size-3.5" aria-hidden />
          Add date
        </button>
      </div>
      {adding ? (
        <DateForm
          initial={{ date: today, title: "", notes: "", addedBy: "" }}
          busy={busy}
          onCancel={() => setAdding(false)}
          onSave={(draft) => save(draft, null)}
        />
      ) : null}
      {shown.length === 0 && !adding ? (
        <p className="rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-3 text-base text-[#F1F5F9]">
          {query.trim() ? "No dates match that search." : "No important dates yet. Add one."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((item) =>
            editing?.sheetRow === item.sheetRow ? (
              <li key={item.sheetRow}>
                <DateForm
                  initial={{ date: item.sortKey || item.date, title: item.title, notes: item.notes, addedBy: item.addedBy }}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSave={(draft) => save(draft, item)}
                />
              </li>
            ) : (
              <li key={`${item.sheetRow}-${item.title}`} className="rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-3">
                <div className="flex flex-wrap items-start gap-3">
                  <CalendarDays className="mt-1 size-5 shrink-0 text-[#F1F5F9]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold break-words text-[#F1F5F9]">{item.title || "Untitled"}</p>
                    <p className="text-base break-words text-[#CBD5E1]">
                      {item.date}
                      {item.notes ? ` · ${item.notes}` : ""}
                    </p>
                    {item.addedBy ? (
                      <p className="text-base break-words text-[#CBD5E1]">Added by {item.addedBy}</p>
                    ) : null}
                  </div>
                  {item.sortKey ? <StatusPill label={countdownLabel(item.sortKey, today) || "No date"} /> : <StatusPill label="No date" />}
                  <RowActions
                    disabled={busy || item.sheetRow < 2}
                    onEdit={() => {
                      setEditing(item);
                      setAdding(false);
                    }}
                    onDelete={() => setConfirming(item)}
                  />
                </div>
                {confirming?.sheetRow === item.sheetRow ? (
                  <Confirm
                    label={`Remove “${item.title}”?`}
                    busy={busy}
                    onCancel={() => setConfirming(null)}
                    onConfirm={() => remove(item)}
                  />
                ) : null}
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

export function EditableVacations({
  people,
  today,
  query = "",
}: {
  people: AwayAgent[];
  today: string;
  query?: string;
}) {
  const [rows, setRows] = useState(people);
  const [sourcePeople, setSourcePeople] = useState(people);
  const [editing, setEditing] = useState<AwayAgent | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<AwayAgent | null>(null);
  const [busy, setBusy] = useState(false);

  if (people !== sourcePeople) {
    setSourcePeople(people);
    setRows(people);
  }

  const shown = rows.filter((person) => matches(query, [person.agent, person.range, person.notes, person.addedBy]));

  async function save(
    draft: { agent: string; start: string; end: string; notes: string; addedBy: string },
    current: AwayAgent | null,
  ) {
    const previous = rows;
    setBusy(true);
    const optimistic: AwayAgent = {
      agent: draft.agent,
      start: draft.start,
      end: draft.end,
      range: formatDateRange(draft.start, draft.end),
      notes: draft.notes.trim(),
      status: current?.status || "new",
      addedBy: draft.addedBy,
      sheetRow: current?.sheetRow ?? 0,
    };
    setRows((items) =>
      current
        ? items.map((item) => (item.sheetRow === current.sheetRow ? optimistic : item))
        : [optimistic, ...items].sort((a, b) => a.start.localeCompare(b.start)),
    );
    const result = await saveVacation({
      sheetRow: current?.sheetRow ?? 0,
      ...draft,
      originalAgent: current?.agent ?? "",
      originalStart: current?.start ?? "",
      originalEnd: current?.end ?? "",
    });
    setBusy(false);
    if (!result.ok) {
      setRows(previous);
      notify(result.message, "error");
      return;
    }
    setRows((items) =>
      items.map((item) =>
        item.agent === optimistic.agent && item.start === optimistic.start && item.sheetRow === optimistic.sheetRow
          ? { ...item, sheetRow: result.sheetRow || item.sheetRow }
          : item,
      ),
    );
    setEditing(null);
    setAdding(false);
    notify(result.message, "ok");
  }

  async function remove(current: AwayAgent) {
    const previous = rows;
    setBusy(true);
    setRows((items) =>
      items
        .filter((item) => item.sheetRow !== current.sheetRow)
        .map((item) =>
          item.sheetRow > current.sheetRow ? { ...item, sheetRow: item.sheetRow - 1 } : item,
        ),
    );
    const result = await removeVacation({
      sheetRow: current.sheetRow,
      originalAgent: current.agent,
      originalStart: current.start,
      originalEnd: current.end,
    });
    setBusy(false);
    setConfirming(null);
    if (!result.ok) {
      setRows(previous);
      notify(result.message, "error");
      return;
    }
    notify(result.message, "ok");
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setEditing(null);
          }}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1D4ED8] px-4 text-base font-semibold text-[#F8FAFC] transition hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C33]"
        >
          <Plus className="size-3.5" aria-hidden />
          Add time off
        </button>
      </div>
      {adding ? (
        <VacationForm
          initial={{ agent: agents[0], start: today, end: today, notes: "", addedBy: "" }}
          busy={busy}
          onCancel={() => setAdding(false)}
          onSave={(draft) => save(draft, null)}
        />
      ) : null}
      {shown.length === 0 && !adding ? (
        <p className="rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-3 text-base text-[#F1F5F9]">
          {query.trim() ? "No one matches that search." : "No vacation days yet. Add one."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((person) => {
            const awayNow = person.start <= today && person.end >= today;
            const label = awayNow ? "Away now" : countdownLabel(person.start, today);
            return editing?.sheetRow === person.sheetRow ? (
              <li key={person.sheetRow}>
                <VacationForm
                  initial={{ agent: person.agent, start: person.start, end: person.end, notes: person.notes, addedBy: person.addedBy }}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSave={(draft) => save(draft, person)}
                />
              </li>
            ) : (
              <li key={`${person.sheetRow}-${person.agent}`} className="rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-3">
                <div className="flex flex-wrap items-start gap-3">
                  <Plane className="mt-1 size-5 shrink-0 text-[#F1F5F9]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold break-words text-[#F1F5F9]">{person.agent}</p>
                    <p className="text-base break-words text-[#CBD5E1]">
                      {person.range}
                      {person.notes ? ` · ${person.notes}` : ""}
                    </p>
                    {person.addedBy ? (
                      <p className="text-base break-words text-[#CBD5E1]">Added by {person.addedBy}</p>
                    ) : null}
                  </div>
                  {label ? <StatusPill label={label} /> : null}
                  <RowActions
                    disabled={busy || person.sheetRow < 2}
                    onEdit={() => {
                      setEditing(person);
                      setAdding(false);
                    }}
                    onDelete={() => setConfirming(person)}
                  />
                </div>
                {confirming?.sheetRow === person.sheetRow ? (
                  <Confirm
                    label={`Remove ${person.agent}'s ${person.range}?`}
                    busy={busy}
                    onCancel={() => setConfirming(null)}
                    onConfirm={() => remove(person)}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EditorSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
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

function RowActions({
  disabled,
  onEdit,
  onDelete,
}: {
  disabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <span className="flex shrink-0 flex-wrap gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={onEdit}
        className="inline-flex h-11 items-center gap-1 rounded-full border border-[#93C5FD] bg-[#16233F] px-3 text-base font-semibold text-[#F1F5F9] transition hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C33] disabled:opacity-40"
      >
        <Pencil className="size-4" aria-hidden />
        Edit
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className="inline-flex h-11 items-center gap-1 rounded-full border border-[#FECACA] bg-[#3F1515] px-3 text-base font-semibold text-[#FECACA] transition hover:bg-[#5C1A1A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C33] disabled:opacity-40"
      >
        <Trash2 className="size-4" aria-hidden />
        Delete
      </button>
    </span>
  );
}

function Confirm({
  label,
  busy,
  onCancel,
  onConfirm,
}: {
  label: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <EditorSheet title="Confirm delete" onClose={onCancel}>
      <div className="flex flex-col gap-4 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="text-base text-[#F1F5F9]">{label}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="inline-flex h-12 items-center justify-center rounded-xl border border-[#5A7190] px-4 text-base font-semibold text-[#F1F5F9]">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-[#7f1d1d] px-4 text-base font-semibold text-[#F8FAFC] transition hover:bg-[#991b1b] disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
    </EditorSheet>
  );
}

function DateForm({
  initial,
  busy,
  onCancel,
  onSave,
}: {
  initial: { date: string; title: string; notes: string; addedBy: string };
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: { date: string; title: string; notes: string; addedBy: string }) => void;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <EditorSheet title="Important date" onClose={onCancel}>
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.title.trim() || !draft.date || !draft.addedBy) return;
          onSave(draft);
        }}
      >
        <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-4 py-4">
          <input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} className={fieldClass} aria-label="Date" />
          <input required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Title" className={fieldClass} aria-label="Title" />
          <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Notes" className={fieldClass} aria-label="Notes" />
          <label className="grid gap-1 text-base font-semibold text-[#F1F5F9]">
            Added by
            <select
              required
              value={draft.addedBy}
              onChange={(event) => setDraft({ ...draft, addedBy: event.target.value })}
              className={fieldClass}
              aria-label="Added by"
            >
              <option value="" disabled>
                Choose a team member
              </option>
              {agents.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FormButtons busy={busy} onCancel={onCancel} />
      </form>
    </EditorSheet>
  );
}

function VacationForm({
  initial,
  busy,
  onCancel,
  onSave,
}: {
  initial: { agent: string; start: string; end: string; notes: string; addedBy: string };
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: { agent: string; start: string; end: string; notes: string; addedBy: string }) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const invalid = draft.end < draft.start;
  return (
    <EditorSheet title="Vacation days" onClose={onCancel}>
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (invalid || !draft.addedBy) return;
          onSave(draft);
        }}
      >
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto px-4 py-4">
          <select value={draft.agent} onChange={(event) => setDraft({ ...draft, agent: event.target.value })} className={fieldClass} aria-label="Agent">
            {agents.map((agent) => (
              <option key={agent} value={agent}>
                {agent}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required type="date" value={draft.start} onChange={(event) => setDraft({ ...draft, start: event.target.value })} className={fieldClass} aria-label="Start date" />
            <input required type="date" value={draft.end} onChange={(event) => setDraft({ ...draft, end: event.target.value })} className={fieldClass} aria-label="End date" />
          </div>
          {invalid ? <p className="text-base text-[#FECACA]">The end date is before the start date.</p> : null}
          <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Notes" className={fieldClass} aria-label="Notes" />
          <label className="grid gap-1 text-base font-semibold text-[#F1F5F9]">
            Added by
            <select
              required
              value={draft.addedBy}
              onChange={(event) => setDraft({ ...draft, addedBy: event.target.value })}
              className={fieldClass}
              aria-label="Added by"
            >
              <option value="" disabled>
                Choose a team member
              </option>
              {agents.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FormButtons busy={busy} onCancel={onCancel} />
      </form>
    </EditorSheet>
  );
}

function FormButtons({ busy, onCancel }: { busy: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-col gap-2 border-t border-[#5A7190] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
      <button type="button" onClick={onCancel} className="inline-flex h-12 items-center justify-center rounded-xl border border-[#5A7190] px-4 text-base font-semibold text-[#F1F5F9]">
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 items-center justify-center rounded-xl bg-[#1D4ED8] px-4 text-base font-semibold text-[#F8FAFC] transition hover:bg-[#1E40AF] disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
