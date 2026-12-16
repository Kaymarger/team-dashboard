"use client";

import { useState, type ReactNode } from "react";
import { AlertTriangle, CalendarDays, CalendarOff, CheckCircle2, Clock, Plane, Scale, ClipboardList } from "lucide-react";
import { RemoveSubjectsSheet } from "@/components/remove-subjects-sheet";
import {
  countdownLabel,
  pendingMentionsExtend,
  daysBetween,
  formatDateRange,
  parseSheetDate,
  type AwayAgent,
  type ImportantDate,
  type NotaryOption,
  type OutstandingNotary,
  type PendingSubject,
} from "@/lib/sheet-tables";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dateParts(sortKey: string | null): { month: string; day: string } | null {
  if (!sortKey) return null;
  const match = sortKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return null;
  return { month, day: String(Number(match[3])) };
}

export function StatusPill({ label }: { label: string }) {
  const late = label.includes("overdue");
  const distinct = label === "Extended" || label === "Away now";
  const missing = label === "No date";
  const soon =
    !distinct &&
    (label === "Today" ||
      label === "Tomorrow" ||
      (label.startsWith("In ") && Number(label.split(" ")[1]) <= 7));
  const Icon = late ? AlertTriangle : missing ? CalendarOff : soon || distinct ? Clock : CheckCircle2;
  const tone = late
    ? "border border-[#FECACA] bg-[#5C1A1A] text-[#FECACA]"
    : distinct
      ? "border border-[#C4B5FD] bg-[rgba(139,92,246,0.22)] text-[#E9D5FF]"
      : missing
        ? "border border-[#94A3B8] bg-[#243044] text-[#E2E8F0]"
        : soon
          ? "border border-[#93C5FD] bg-[rgba(59,130,246,0.18)] text-[#93C5FD]"
          : "border border-[#86EFAC] bg-[#0F3D24] text-[#BBF7D0]";
  return (
    <span className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-base font-semibold ${tone}`}>
      <Icon className="size-4" aria-hidden />
      {label}
    </span>
  );
}

function ShowMore({ count, children }: { count: number; children: (limit: number) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const limit = open ? count : Math.min(count, 6);
  return (
    <div>
      {children(limit)}
      {count > 6 ? (
        <button
          type="button"
          className="mt-3 inline-flex min-h-11 items-center rounded-full border border-[#5A7190] bg-[#111C33] px-4 text-base font-semibold text-[#F1F5F9] transition hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Show fewer" : `Show all (${count})`}
        </button>
      ) : null}
    </div>
  );
}

function includesQuery(query: string, parts: string[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return parts.join(" ").toLowerCase().includes(q);
}

function byUrgency(today: string, key: string | null): number {
  if (!key) return 10_000;
  return daysBetween(today, key) ?? 10_000;
}

function DateBadge({ sortKey, fallback }: { sortKey: string | null; fallback?: string }) {
  const parts = dateParts(sortKey);
  return (
    <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-[#5A7190] bg-[#16233F]">
      <span className="text-xs font-semibold tracking-wide text-[#F1F5F9] uppercase">
        {parts?.month ?? "Date"}
      </span>
      <span className="text-base leading-none font-semibold text-[#F1F5F9]">{parts?.day ?? fallback ?? "—"}</span>
    </span>
  );
}

function NotaryMissingBadges({ buyer, seller }: { buyer: boolean; seller: boolean }) {
  const badge =
    "inline-flex min-h-11 items-center rounded-full border px-3 text-base font-semibold";
  return (
    <span className="flex flex-wrap gap-2">
      {buyer ? (
        <span className={`${badge} border-[#93C5FD] bg-[rgba(59,130,246,0.18)] text-[#93C5FD]`}>Buyer notary missing</span>
      ) : null}
      {seller ? (
        <span className={`${badge} border-[#C4B5FD] bg-[rgba(139,92,246,0.22)] text-[#E9D5FF]`}>Seller notary missing</span>
      ) : null}
    </span>
  );
}

function EmptyNote({ icon: Icon, children }: { icon: typeof CalendarDays; children: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-base text-[#F1F5F9]">{children}</p>
    </div>
  );
}

export function UpcomingDates({
  dates,
  today,
  query = "",
}: {
  dates: ImportantDate[];
  today: string;
  query?: string;
}) {
  const upcoming = dates
    .filter((item) => item.when !== "past")
    .filter((item) => includesQuery(query, [item.title, item.notes, item.date]))
    .slice(0, 6);
  if (!upcoming.length) {
    return (
      <EmptyNote icon={CalendarDays}>
        {query.trim() ? "No dates match that search." : "Nothing on the calendar yet."}
      </EmptyNote>
    );
  }
  return (
    <ul className="space-y-2">
      {upcoming.map((item, index) => {
        const label = countdownLabel(item.sortKey, today);
        return (
          <li key={`${item.date}-${item.title}-${index}`} className="flex items-center gap-3 rounded-xl bg-[#16233F] px-3 py-2.5">
            <DateBadge sortKey={item.sortKey} />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold break-words text-[#F1F5F9]">{item.title || "Untitled"}</p>
              {item.notes ? <p className="mt-0.5 line-clamp-1 text-base text-[#CBD5E1]">{item.notes}</p> : null}
            </div>
            {label ? <StatusPill label={label} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function AwayList({
  people,
  today,
  query = "",
}: {
  people: AwayAgent[];
  today: string;
  query?: string;
}) {
  const shown = people.filter((person) => includesQuery(query, [person.agent, person.range]));
  if (!shown.length) {
    return (
      <EmptyNote icon={Plane}>
        {query.trim() ? "No one matches that search." : "No one is away in the next two weeks."}
      </EmptyNote>
    );
  }
  return (
    <ul className="space-y-2">
      {shown.map((person) => {
        const awayNow = person.start <= today && person.end >= today;
        const label = awayNow ? "Away now" : countdownLabel(person.start, today);
        return (
          <li key={`${person.agent}:${person.start}:${person.end}`} className="flex items-center gap-3 rounded-xl bg-[#16233F] px-3 py-2.5">
            <DateBadge sortKey={person.start} />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold break-words text-[#F1F5F9]">{person.agent}</p>
              <p className="mt-0.5 text-base text-[#CBD5E1]">{person.range}</p>
            </div>
            {label ? <StatusPill label={label} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function PendingList({
  rows,
  today,
  query = "",
}: {
  rows: PendingSubject[];
  today: string;
  query?: string;
}) {
  const [open, setOpen] = useState<PendingSubject | null>(null);
  const shown = rows
    .filter((row) => includesQuery(query, [row.address, row.agent, row.subjectRemovalDate]))
    .slice()
    .sort(
      (a, b) =>
        byUrgency(today, parseSheetDate(a.subjectRemovalDate)) -
        byUrgency(today, parseSheetDate(b.subjectRemovalDate)),
    );
  if (!shown.length) {
    return (
      <EmptyNote icon={ClipboardList}>
        {query.trim() ? "No subjects match that search." : "No subjects are pending."}
      </EmptyNote>
    );
  }
  return (
    <>
    <ShowMore count={shown.length}>
      {(limit) => (
    <ul className="space-y-2">
      {shown.slice(0, limit).map((row, index) => {
        const sortKey = parseSheetDate(row.subjectRemovalDate);
        const countdown = countdownLabel(sortKey, today);
        const extended = Boolean(countdown?.includes("overdue") && pendingMentionsExtend(row));
        const label = extended ? "Extended" : countdown;
        const late = Boolean(label?.includes("overdue"));
        return (
          <li key={`${row.address}-${row.agent}-${index}`}>
            <button
              type="button"
              onClick={() => setOpen(row)}
              className={`flex min-h-11 w-full items-start gap-3 rounded-xl border px-3 py-3 text-left shadow-[0_1px_2px_rgba(11,31,58,0.04)] ${late ? "border-[#5A7190] bg-[#3F1515]" : "border-[#5A7190] bg-[#16233F]"}`}
            >
              <DateBadge sortKey={sortKey} />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold break-words text-[#F1F5F9]">{row.address || "Address not set"}</span>
                <span className="mt-0.5 block text-base break-words text-[#CBD5E1]">
                  {row.agent || "Agent not set"}
                  {sortKey ? ` · ${formatDateRange(sortKey, sortKey)}` : row.subjectRemovalDate ? ` · ${row.subjectRemovalDate}` : ""}
                </span>
              </span>
              {label ? <StatusPill label={label} /> : null}
            </button>
          </li>
        );
      })}
    </ul>
      )}
    </ShowMore>
    {open ? <RemoveSubjectsSheet row={open} today={today} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

export function NotaryList({
  rows,
  today,
  query = "",
}: {
  rows: OutstandingNotary[];
  today: string;
  query?: string;
}) {
  const shown = rows
    .filter((row) => includesQuery(query, [row.address, row.side, row.closingDate]))
    .slice()
    .sort(
      (a, b) => byUrgency(today, parseSheetDate(a.closingDate)) - byUrgency(today, parseSheetDate(b.closingDate)),
    );
  if (!shown.length) {
    return (
      <EmptyNote icon={Scale}>
        {query.trim() ? "No files match that search." : "No deals are missing notary info."}
      </EmptyNote>
    );
  }
  return (
    <ShowMore count={shown.length}>
      {(limit) => (
    <ul className="space-y-2">
      {shown.slice(0, limit).map((row, index) => {
        const sortKey = parseSheetDate(row.closingDate);
        const label = countdownLabel(sortKey, today);
        const late = Boolean(label?.includes("overdue"));
        return (
          <li
            key={`${row.address}-${index}`}
            className={`flex items-start gap-3 rounded-xl border px-3 py-3 shadow-[0_1px_2px_rgba(11,31,58,0.04)] ${late ? "border-[#5A7190] bg-[#3F1515]" : "border-[#5A7190] bg-[#16233F]"}`}
          >
            <DateBadge sortKey={sortKey} />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold break-words text-[#F1F5F9]">{row.address || "Address not set"}</p>
              <div className="mt-2">
                <NotaryMissingBadges buyer={row.buyerMissing} seller={row.sellerMissing} />
              </div>
              <p className="mt-1 text-base text-[#CBD5E1]">
                {sortKey ? formatDateRange(sortKey, sortKey) : row.closingDate || "No closing date"}
              </p>
            </div>
            {label ? <StatusPill label={label} /> : null}
          </li>
        );
      })}
    </ul>
      )}
    </ShowMore>
  );
}

export function CompletionList({
  rows,
  today,
  query = "",
}: {
  rows: NotaryOption[];
  today: string;
  query?: string;
}) {
  const shown = rows
    .filter((row) => includesQuery(query, [row.address, row.side, row.agent, row.client, row.completionDate]))
    .slice()
    .sort(
      (a, b) =>
        byUrgency(today, parseSheetDate(a.completionDate)) - byUrgency(today, parseSheetDate(b.completionDate)),
    );
  if (!shown.length) {
    return (
      <EmptyNote icon={Scale}>
        {query.trim() ? "No completions match that search." : "No deals on Notary Options yet."}
      </EmptyNote>
    );
  }
  const dated = shown.filter((row) => parseSheetDate(row.completionDate));
  const undated = shown.filter((row) => !parseSheetDate(row.completionDate));
  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-base font-semibold text-[#F1F5F9]">With a completion date ({dated.length})</h3>
        {dated.length ? (
          <ShowMore count={dated.length}>
            {(limit) => (
              <ul className="space-y-2">
                {dated.slice(0, limit).map((row, index) => {
                  const sortKey = parseSheetDate(row.completionDate);
                  const label = countdownLabel(sortKey, today) ?? "No date";
                  const late = label.includes("overdue");
                  const who = [row.client, row.agent, row.side].filter(Boolean).join(" · ");
                  return (
                    <li
                      key={`${row.address}-${row.completionDate}-${index}`}
                      className={`flex items-start gap-3 rounded-xl border px-3 py-3 shadow-[0_1px_2px_rgba(11,31,58,0.04)] ${late ? "border-[#5A7190] bg-[#3F1515]" : "border-[#5A7190] bg-[#16233F]"}`}
                    >
                      <DateBadge sortKey={sortKey} />
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold break-words text-[#F1F5F9]">{row.address || "Address not set"}</p>
                        {who ? <p className="mt-0.5 text-base break-words text-[#CBD5E1]">{who}</p> : null}
                      </div>
                      <StatusPill label={label} />
                    </li>
                  );
                })}
              </ul>
            )}
          </ShowMore>
        ) : (
          <p className="text-base text-[#CBD5E1]">No completion dates yet.</p>
        )}
      </div>
      {undated.length ? (
        <div>
          <h3 className="mb-2 text-base font-semibold text-[#F1F5F9]">No completion date ({undated.length})</h3>
          <ul className="space-y-2">
            {undated.map((row, index) => (
              <li key={`${row.address}-nodate-${index}`} className="flex items-start gap-3 rounded-xl border border-[#5A7190] bg-[#16233F] px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold break-words text-[#F1F5F9]">{row.address || "Address not set"}</p>
                  <p className="mt-0.5 text-base break-words text-[#CBD5E1]">{[row.client, row.agent, row.side].filter(Boolean).join(" · ") || "No other details"}</p>
                </div>
                <StatusPill label="No date" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function OutstandingList({ rows }: { rows: OutstandingNotary[] }) {
  if (!rows.length) {
    return <p className="text-base text-[#F1F5F9]">No deals are missing notary info.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((row, index) => (
        <li key={`${row.address}-${index}`} className="text-base leading-snug break-words text-[#F1F5F9]">
          <span className="font-medium">{row.address || "Address not set"}</span>
          <span className="mt-1 block">
            <NotaryMissingBadges buyer={row.buyerMissing} seller={row.sellerMissing} />
          </span>
          <span className="text-[#CBD5E1]">{row.closingDate ? ` · ${row.closingDate}` : ""}</span>
        </li>
      ))}
    </ul>
  );
}
