"use client";

import { useState } from "react";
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
  "h-11 w-full min-w-0 rounded-xl border border-[#6b7c90] bg-white px-3 text-base text-[#0f172a] outline-none focus-visible:border-[#0B1F3A] focus-visible:ring-2 focus-visible:ring-[#0B1F3A]";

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
    .filter((item) => matches(query, [item.title, item.notes, item.date]));

  async function save(draft: { date: string; title: string; notes: string }, current: ImportantDate | null) {
    const previous = rows;
    setBusy(true);
    const optimistic: ImportantDate = {
      date: draft.date,
      title: draft.title.trim(),
      notes: draft.notes.trim(),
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
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#0B1F3A] px-4 text-base font-semibold text-white transition hover:bg-[#13294B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2"
        >
          <Plus className="size-3.5" aria-hidden />
          Add date
        </button>
      </div>
      {adding ? (
        <DateForm
          initial={{ date: today, title: "", notes: "" }}
          busy={busy}
          onCancel={() => setAdding(false)}
          onSave={(draft) => save(draft, null)}
        />
      ) : null}
      {shown.length === 0 && !adding ? (
        <p className="rounded-xl border border-[#6b7c90] bg-[#f8fafc] px-3 py-3 text-base text-[#0f172a]">
          {query.trim() ? "No dates match that search." : "No important dates yet. Add one."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((item) =>
            editing?.sheetRow === item.sheetRow ? (
              <li key={item.sheetRow}>
                <DateForm
                  initial={{ date: item.sortKey || item.date, title: item.title, notes: item.notes }}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSave={(draft) => save(draft, item)}
                />
              </li>
            ) : (
              <li key={`${item.sheetRow}-${item.title}`} className="rounded-xl border border-[#6b7c90] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(11,31,58,0.04)]">
                <div className="flex flex-wrap items-start gap-3">
                  <CalendarDays className="mt-1 size-5 shrink-0 text-[#0B1F3A]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold break-words text-[#1a1a1a]">{item.title || "Untitled"}</p>
                    <p className="text-base break-words text-[#3a3a3a]">
                      {item.date}
                      {item.notes ? ` · ${item.notes}` : ""}
                    </p>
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

  const shown = rows.filter((person) => matches(query, [person.agent, person.range, person.notes]));

  async function save(
    draft: { agent: string; start: string; end: string; notes: string },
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
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#0B1F3A] px-4 text-base font-semibold text-white transition hover:bg-[#13294B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2"
        >
          <Plus className="size-3.5" aria-hidden />
          Add time off
        </button>
      </div>
      {adding ? (
        <VacationForm
          initial={{ agent: agents[0], start: today, end: today, notes: "" }}
          busy={busy}
          onCancel={() => setAdding(false)}
          onSave={(draft) => save(draft, null)}
        />
      ) : null}
      {shown.length === 0 && !adding ? (
        <p className="rounded-xl border border-[#6b7c90] bg-[#f8fafc] px-3 py-3 text-base text-[#0f172a]">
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
                  initial={{ agent: person.agent, start: person.start, end: person.end, notes: person.notes }}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSave={(draft) => save(draft, person)}
                />
              </li>
            ) : (
              <li key={`${person.sheetRow}-${person.agent}`} className="rounded-xl border border-[#6b7c90] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(11,31,58,0.04)]">
                <div className="flex flex-wrap items-start gap-3">
                  <Plane className="mt-1 size-5 shrink-0 text-[#0B1F3A]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold break-words text-[#1a1a1a]">{person.agent}</p>
                    <p className="text-base break-words text-[#3a3a3a]">
                      {person.range}
                      {person.notes ? ` · ${person.notes}` : ""}
                    </p>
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
        className="inline-flex h-11 items-center gap-1 rounded-full border border-[#0B1F3A] bg-white px-3 text-base font-semibold text-[#0B1F3A] transition hover:bg-[#e8eef6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2 disabled:opacity-40"
      >
        <Pencil className="size-4" aria-hidden />
        Edit
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className="inline-flex h-11 items-center gap-1 rounded-full border border-[#7f1d1d] bg-white px-3 text-base font-semibold text-[#7f1d1d] transition hover:bg-[#fff5f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2 disabled:opacity-40"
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
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-2">
      <p className="min-w-0 flex-1 text-base text-[#1a1a1a]">{label}</p>
      <button type="button" onClick={onCancel} className="inline-flex h-11 items-center rounded-full border border-[#6b7c90] px-3 text-base font-semibold text-[#0f172a]">
        Cancel
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className="inline-flex h-11 items-center rounded-full bg-[#7f1d1d] px-3 text-base font-semibold text-white transition hover:bg-[#991b1b] disabled:opacity-60"
      >
        Delete
      </button>
    </div>
  );
}

function DateForm({
  initial,
  busy,
  onCancel,
  onSave,
}: {
  initial: { date: string; title: string; notes: string };
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: { date: string; title: string; notes: string }) => void;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      className="grid gap-2 rounded-xl border border-[#6b7c90] bg-[#f8fafc] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.title.trim() || !draft.date) return;
        onSave(draft);
      }}
    >
      <input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} className={fieldClass} aria-label="Date" />
      <input required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Title" className={fieldClass} aria-label="Title" />
      <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Notes" className={fieldClass} aria-label="Notes" />
      <FormButtons busy={busy} onCancel={onCancel} />
    </form>
  );
}

function VacationForm({
  initial,
  busy,
  onCancel,
  onSave,
}: {
  initial: { agent: string; start: string; end: string; notes: string };
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: { agent: string; start: string; end: string; notes: string }) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const invalid = draft.end < draft.start;
  return (
    <form
      className="grid gap-2 rounded-xl border border-[#6b7c90] bg-[#f8fafc] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (invalid) return;
        onSave(draft);
      }}
    >
      <select value={draft.agent} onChange={(event) => setDraft({ ...draft, agent: event.target.value })} className={fieldClass} aria-label="Agent">
        {agents.map((agent) => (
          <option key={agent} value={agent}>
            {agent}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input required type="date" value={draft.start} onChange={(event) => setDraft({ ...draft, start: event.target.value })} className={fieldClass} aria-label="Start date" />
        <input required type="date" value={draft.end} onChange={(event) => setDraft({ ...draft, end: event.target.value })} className={fieldClass} aria-label="End date" />
      </div>
      {invalid ? <p className="text-sm text-[#7f1d1d]">The end date is before the start date.</p> : null}
      <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Notes" className={fieldClass} aria-label="Notes" />
      <FormButtons busy={busy} onCancel={onCancel} />
    </form>
  );
}

function FormButtons({ busy, onCancel }: { busy: boolean; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <button type="button" onClick={onCancel} className="inline-flex h-11 items-center rounded-full border border-[#6b7c90] px-3 text-base font-semibold text-[#0f172a]">
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 items-center rounded-full bg-[#0B1F3A] px-4 text-base font-semibold text-white transition hover:bg-[#13294B] disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
