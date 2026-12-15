"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import {
  CalendarDays,
  ClipboardList,
  DollarSign,
  FolderOpen,
  History,
  Home,
  LineChart,
  LogOut,
  Plane,
  Scale,
  Search,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/login/actions";
import { ActionBoard } from "@/components/action-board";
import { ToastHost } from "@/components/form-feedback";
import { ListingsCard } from "@/components/listings-card";
import { RecentSubmissions } from "@/components/recent-submissions";
import { CompletionList, NotaryList, PendingList } from "@/components/readouts";
import { EditableDates, EditableVacations } from "@/components/schedule-editor";
import { brand } from "@/config/brand";
import { quickLinks } from "@/config/links";
import {
  parseSheetDate,
  shownPendingSubjects,
  type AwayAgent,
  type ImportantDate,
  type NotaryOption,
  type OutstandingNotary,
  type PendingSubject,
} from "@/lib/sheet-tables";

type ListingRow = {
  address: string;
  mls: string;
  mlsUrl: string;
  strataUrl: string;
  mediaUrl: string;
};

const linkIcons = [FolderOpen, LineChart, Home, History];

const cardClass =
  "rounded-2xl border border-[#5A7190] bg-[#111C33] shadow-[0_8px_28px_rgba(0,0,0,0.28)]";

function compactVolume(value: string | null): string {
  if (!value) return "—";
  const amount = Number(value.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(amount) || Math.abs(amount) < 1_000_000) return value;
  return `$${(amount / 1_000_000).toFixed(1)}M`;
}

const searchClass =
  "h-11 w-full rounded-full border border-[#5A7190] bg-[#0A1222] pr-4 pl-10 text-base text-[#F1F5F9] outline-none transition placeholder:text-[#94A3B8] focus-visible:border-[#93C5FD] focus-visible:ring-2 focus-visible:ring-[#93C5FD]";

function SectionCard({
  id,
  icon: Icon,
  title,
  count,
  children,
}: {
  id?: string;
  icon: LucideIcon;
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`${cardClass} min-w-0 scroll-mt-28 p-4`}>
      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-[#16233F] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-[#93C5FD]">
            <Icon className="size-5" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-[#F1F5F9]">{title}</h2>
        </div>
        {typeof count === "number" ? (
          <span className="text-base font-semibold text-[#F1F5F9] tabular-nums">{count}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function HeroStat({
  label,
  value,
  hint,
  icon: Icon,
  alert,
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  alert?: boolean;
  href?: string;
}) {
  const body = (
    <section className={`${cardClass} min-w-0 ${href ? "transition hover:border-[#93C5FD]" : ""}`}>
      <div className="flex items-center justify-between gap-3 border-b border-[#5A7190] bg-[#16233F] px-4 py-3">
        <p className="text-base leading-tight font-semibold text-[#F1F5F9] uppercase">{label}</p>
        <Icon className={`size-5 shrink-0 ${alert ? "text-[#FECACA]" : "text-[#93C5FD]"}`} aria-hidden />
      </div>
      <div className="px-4 py-4">
        <p className="text-3xl font-semibold tracking-tight text-[#F1F5F9] tabular-nums sm:text-4xl">{value}</p>
        <p className={`mt-1 min-h-6 text-base ${alert ? "font-semibold text-[#FECACA]" : "text-[#CBD5E1]"}`}>{hint}</p>
      </div>
    </section>
  );
  if (!href) return body;
  return (
    <a href={href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1222]">
      {body}
    </a>
  );
}

export function DashboardShell({
  dateLabel,
  today,
  loadedAt,
  ytd,
  teamVolume,
  away,
  dates,
  listings,
  listingsError,
  listingsFailed,
  pendingSubjects,
  outstandingNotary,
  notaryOptions,
}: {
  dateLabel: string;
  today: string;
  loadedAt: string;
  ytd: string | null;
  teamVolume: string | null;
  away: AwayAgent[];
  dates: ImportantDate[];
  listings: ListingRow[];
  listingsError: string | null;
  listingsFailed: boolean;
  pendingSubjects: PendingSubject[];
  outstandingNotary: OutstandingNotary[];
  notaryOptions: NotaryOption[];
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shownListings = q
    ? listings.filter((listing) => `${listing.address} ${listing.mls}`.toLowerCase().includes(q))
    : listings;
  const upcomingCount = dates.filter((item) => item.when !== "past").length;
  const pending = shownPendingSubjects(pendingSubjects, today);
  const extendedCount = pending.filter((row) => {
    const key = parseSheetDate(row.subjectRemovalDate);
    return Boolean(key && key < today);
  }).length;
  const completionCount = notaryOptions.filter((row) => {
    const key = parseSheetDate(row.completionDate);
    return Boolean(key && key >= today);
  }).length;

  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-[#C9A227] bg-[#070E1C] text-[#F1F5F9]">
        <div className="mx-auto w-full min-w-0 max-w-[1200px] pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-6">
          <div className="flex items-center gap-3 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Image
                src={brand.logo}
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-xl bg-[#F8FAFC] object-contain p-1"
              />
              <div className="min-w-0">
                <p className="text-base font-semibold tracking-tight break-words text-[#F1F5F9]">{brand.group}</p>
                <p className="truncate text-base text-[#CBD5E1]">Team Dashboard</p>
              </div>
            </div>
            <label className="relative hidden w-64 shrink-0 md:block">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#CBD5E1]" aria-hidden />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                className={searchClass}
              />
            </label>
            <form action={logout} className="shrink-0">
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#5A7190] bg-[#111C33] px-3 text-base font-semibold text-[#F1F5F9] transition hover:border-[#93C5FD] hover:bg-[#16233F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070E1C]"
              >
                <LogOut className="size-4" aria-hidden />
                Sign out
              </button>
            </form>
          </div>
          <label className="relative block pb-3 md:hidden">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#CBD5E1]" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className={searchClass}
            />
          </label>
          <nav aria-label="Sections" className="flex gap-2 overflow-x-auto pb-3 [-ms-overflow-style:none] [scrollbar-width:none]">
            {[
              ["#overview", "Overview"],
              ["#schedule", "Schedule"],
              ["#actions", "Actions"],
              ["#current-listings", "Listings"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="inline-flex h-11 shrink-0 items-center rounded-full border border-[#5A7190] bg-[#111C33] px-3 text-base font-semibold text-[#F1F5F9] transition hover:border-[#93C5FD] hover:bg-[#16233F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070E1C]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <ToastHost />

      <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-5 pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-6 sm:pt-6 sm:pb-8">
        <div id="overview" className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#F1F5F9]">Team Overview</h1>
            <p className="mt-1 text-base text-[#CBD5E1]">
              {dateLabel}
              <span className="mx-1.5 text-[#5A7190]">·</span>
              Updated {loadedAt}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <HeroStat label="Transactions YTD" value={ytd ?? "—"} icon={TrendingUp} />
          <HeroStat
            label="Team Volume YTD"
            value={compactVolume(teamVolume)}
            hint={teamVolume && compactVolume(teamVolume) !== teamVolume ? teamVolume : undefined}
            icon={DollarSign}
          />
          <HeroStat
            label="Pending subjects"
            value={String(pending.length)}
            hint={extendedCount ? `${extendedCount} extended` : "None overdue"}
            icon={ClipboardList}
            href="#pending-subjects"
          />
          <HeroStat
            label="Completions with dates"
            value={String(completionCount)}
            hint={`${notaryOptions.length} Notary Options rows`}
            icon={Scale}
            href="#completions"
          />
        </div>

        <div id="schedule" className="flex scroll-mt-28 flex-col gap-4 min-[900px]:flex-row min-[900px]:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <SectionCard id="important-dates" icon={CalendarDays} title="Important Dates" count={upcomingCount}>
              <EditableDates dates={dates} today={today} query={query} />
            </SectionCard>
            <SectionCard id="out-of-town" icon={Plane} title="Out of Town" count={away.length}>
              <EditableVacations people={away} today={today} query={query} />
            </SectionCard>
            <SectionCard id="pending-subjects" icon={ClipboardList} title="Pending Subjects" count={pending.length}>
              <PendingList rows={pending} today={today} query={query} />
            </SectionCard>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <SectionCard id="completions" icon={Scale} title="Completions" count={notaryOptions.length}>
              <CompletionList rows={notaryOptions} today={today} query={query} />
            </SectionCard>
            <SectionCard id="outstanding-notary" icon={Scale} title="Outstanding Notary" count={outstandingNotary.length}>
              <NotaryList rows={outstandingNotary} today={today} query={query} />
            </SectionCard>
          </div>
        </div>

        <RecentSubmissions />

        <section id="actions" className="min-w-0 scroll-mt-28">
          <h2 className="mb-3 text-lg font-semibold tracking-tight text-[#F1F5F9]">Actions</h2>
          <ActionBoard
            query={query}
            listings={shownListings}
            listingsFailed={listingsFailed}
            pendingSubjects={pending}
            outstandingNotary={outstandingNotary}
            notaryOptions={notaryOptions.map((row) => row.address).filter(Boolean)}
          />
        </section>

        <section id="current-listings" className={`${cardClass} min-w-0 scroll-mt-24 p-4`}>
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-[#16233F] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-[#93C5FD]">
                <Home className="size-5" aria-hidden />
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-[#F1F5F9]">Current Listings</h2>
            </div>
            <span className="text-base font-semibold text-[#F1F5F9] tabular-nums">{shownListings.length}</span>
          </div>
          <ListingsCard listings={shownListings} error={listingsFailed ? listingsError : null} />
        </section>

        <section className={`${cardClass} min-w-0 p-4`}>
          <h2 className="rounded-xl bg-[#16233F] px-3 py-3 text-lg font-semibold tracking-tight text-[#F1F5F9]">Quick Links</h2>
          <div className="mt-4 flex w-full min-w-0 flex-wrap gap-2">
            {quickLinks.map((link, index) => {
              const Icon = linkIcons[index] ?? FolderOpen;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 max-w-full items-center gap-2 rounded-full border border-[#5A7190] bg-[#16233F] px-4 text-base font-semibold text-[#F1F5F9] transition hover:border-[#93C5FD] hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C33]"
                >
                  <Icon className="size-4" aria-hidden />
                  {link.label}
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
