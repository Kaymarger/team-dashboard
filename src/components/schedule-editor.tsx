"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Pencil, Plane, Plus, Trash2 } from "lucide-react";
import { agents } from "@/config/agents";
import {
  removeImportantDate,
  removeVacation,
  saveImportantDate,
  saveVacation,
} from "@/app/schedule-actions";
import { notify } from "@/components/form-feedback";
import {
  countdownLabel,
  formatDateRange,
  type AwayAgent,
  type ImportantDate,
} from "@/lib/sheet-tables";

const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#e6e1d8] bg-white px-3 text-base text-[#1a2744] outline-none focus-visible:border-[#a8875a] focus-visible:ring-2 focus-visible:ring-[#a8875a]/40";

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
  const [editing, setEditing] = useState<ImportantDate | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<ImportantDate | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setRows(dates), [dates]);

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
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a2744] px-3 text-xs font-semibold text-white transition hover:bg-[#24344f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a]"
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
        <p className="rounded-xl bg-[#f7f6f3] px-3 py-3 text-sm text-[#716c65]">
          {query.trim() ? "No dates match that search." : "Nothing on the calendar yet."}
        </p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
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
              <li key={`${item.sheetRow}-${item.title}`} className="rounded-xl bg-[#f7f6f3] px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <CalendarDays className="size-4 shrink-0 text-[#9a7344]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1a2744]">{item.title || "Untitled"}</p>
                    <p className="truncate text-xs text-[#716c65]">
                      {item.date}
                      {item.notes ? ` · ${item.notes}` : ""}
                    </p>
                  </div>
                  {item.sortKey ? (
                    <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-[#f3ece3] px-2 text-[0.7rem] font-medium text-[#8c6b3e]">
                      {countdownLabel(item.sortKey, today)}
                    </span>
                  ) : null}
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
  const [editing, setEditing] = useState<AwayAgent | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<AwayAgent | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setRows(people), [people]);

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
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1a2744] px-3 text-xs font-semibold text-white transition hover:bg-[#24344f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a]"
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
        <p className="rounded-xl bg-[#f7f6f3] px-3 py-3 text-sm text-[#716c65]">
          {query.trim() ? "No one matches that search." : "No upcoming time off."}
        </p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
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
              <li key={`${person.sheetRow}-${person.agent}`} className="rounded-xl bg-[#f7f6f3] px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <Plane className="size-4 shrink-0 text-[#9a7344]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1a2744]">{person.agent}</p>
                    <p className="truncate text-xs text-[#716c65]">
                      {person.range}
                      {person.notes ? ` · ${person.notes}` : ""}
                    </p>
                  </div>
                  {label ? (
                    <span
                      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2 text-[0.7rem] font-medium ${awayNow ? "bg-[#1a2744] text-white" : "bg-[#f3ece3] text-[#8c6b3e]"}`}
                    >
                      {label}
                    </span>
                  ) : null}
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
    <span className="flex shrink-0 gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={onEdit}
        className="inline-flex size-9 items-center justify-center rounded-full text-[#1a2744] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a] disabled:opacity-40"
        aria-label="Edit"
      >
        <Pencil className="size-3.5" aria-hidden />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className="inline-flex size-9 items-center justify-center rounded-full text-[#6b3a2e] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a] disabled:opacity-40"
        aria-label="Delete"
      >
        <Trash2 className="size-3.5" aria-hidden />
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
      <p className="min-w-0 flex-1 text-sm text-[#1a2744]">{label}</p>
      <button type="button" onClick={onCancel} className="h-9 rounded-full px-3 text-sm text-[#3f3f3f]">
        Cancel
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className="h-9 rounded-full bg-[#6b3a2e] px-3 text-sm font-semibold text-white disabled:opacity-60"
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
      className="grid gap-2 rounded-xl bg-white p-3 ring-1 ring-[#e6e1d8]"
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
      className="grid gap-2 rounded-xl bg-white p-3 ring-1 ring-[#e6e1d8]"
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
      {invalid ? <p className="text-sm text-[#6b3a2e]">The end date is before the start date.</p> : null}
      <input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Notes" className={fieldClass} aria-label="Notes" />
      <FormButtons busy={busy} onCancel={onCancel} />
    </form>
  );
}

function FormButtons({ busy, onCancel }: { busy: boolean; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <button type="button" onClick={onCancel} className="h-10 rounded-full px-3 text-sm text-[#3f3f3f]">
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="h-10 rounded-full bg-[#1a2744] px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
