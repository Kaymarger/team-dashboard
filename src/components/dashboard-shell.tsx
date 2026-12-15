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
  "rounded-2xl border border-[#6b7c90] bg-white shadow-[0_1px_2px_rgba(11,31,58,0.04),0_10px_28px_rgba(11,31,58,0.06)]";

function compactVolume(value: string | null): string {
  if (!value) return "—";
  const amount = Number(value.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(amount) || Math.abs(amount) < 1_000_000) return value;
  return `$${(amount / 1_000_000).toFixed(1)}M`;
}

const searchClass =
  "h-11 w-full rounded-full border border-[#6b7c90] bg-white pr-4 pl-10 text-base text-[#0f172a] outline-none transition placeholder:text-[#334155] focus-visible:border-[#0B1F3A] focus-visible:ring-2 focus-visible:ring-[#0B1F3A]";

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
    <section id={id} className={`${cardClass} min-w-0 scroll-mt-28 p-4 sm:p-6`}>
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-[#e8eef6] px-3 py-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
            <Icon className="size-5" aria-hidden />
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-[#0B1F3A]">{title}</h2>
        </div>
        {typeof count === "number" ? (
          <span className="text-base font-semibold text-[#0B1F3A] tabular-nums">{count}</span>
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
    <section className={`${cardClass} relative min-w-0 overflow-hidden ${href ? "transition hover:-translate-y-px hover:shadow-[0_12px_32px_rgba(11,31,58,0.12)]" : ""}`}>
      <div className="flex items-center justify-between gap-3 bg-[#0B1F3A] px-4 py-3 text-white">
        <p className="text-base leading-tight font-semibold uppercase">{label}</p>
        <Icon className="size-5 shrink-0" aria-hidden />
      </div>
      <div className="px-4 py-4">
        <p className="text-3xl font-semibold tracking-tight text-[#0B1F3A] tabular-nums sm:text-4xl">{value}</p>
        {hint ? <p className={`mt-1 text-base ${alert ? "font-semibold text-[#7f1d1d]" : "text-[#334155]"}`}>{hint}</p> : null}
      </div>
    </section>
  );
  if (!href) return body;
  return (
    <a href={href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2">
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
  const overdueCount = pendingSubjects.filter((row) => {
    const key = parseSheetDate(row.subjectRemovalDate);
    return Boolean(key && key < today);
  }).length;
  const completionCount = notaryOptions.filter((row) => {
    const key = parseSheetDate(row.completionDate);
    return Boolean(key && key >= today);
  }).length;

  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b-2 border-[#c9a227] bg-[#0B1F3A] text-white">
        <div className="mx-auto w-full min-w-0 max-w-[1200px] pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-6">
          <div className="flex items-center gap-3 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Image
                src={brand.logo}
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain p-1"
              />
              <div className="min-w-0">
                <p className="text-base font-semibold tracking-tight break-words text-white">{brand.group}</p>
                <p className="truncate text-base text-white">Team Dashboard</p>
              </div>
            </div>
            <label className="relative hidden w-64 shrink-0 md:block">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#334155]" aria-hidden />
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
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white bg-transparent px-3 text-base font-semibold text-white transition hover:bg-white hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F3A]"
              >
                <LogOut className="size-4" aria-hidden />
                Sign out
              </button>
            </form>
          </div>
          <label className="relative block pb-3 md:hidden">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#334155]" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className={searchClass}
            />
          </label>
          <nav aria-label="Sections" className="flex flex-wrap gap-2 pb-3">
            {[
              ["#overview", "Overview"],
              ["#schedule", "Schedule"],
              ["#actions", "Actions"],
              ["#current-listings", "Listings"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="inline-flex h-11 shrink-0 items-center rounded-full border border-white/70 bg-white/10 px-3 text-base font-semibold text-white transition hover:bg-white hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F3A]"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <ToastHost />

      <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-8 pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-6 sm:pt-8 sm:pb-10">
        <div id="overview" className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#0B1F3A]">Team Overview</h1>
            <p className="mt-1 text-base text-[#334155]">
              {dateLabel}
              <span className="mx-1.5 text-[#6b7c90]">·</span>
              Updated {loadedAt}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <HeroStat label="Transactions YTD" value={ytd ?? "—"} icon={TrendingUp} />
          <HeroStat
            label="Team Volume YTD"
            value={compactVolume(teamVolume)}
            hint={teamVolume && compactVolume(teamVolume) !== teamVolume ? teamVolume : undefined}
            icon={DollarSign}
          />
          <HeroStat
            label="Pending subjects"
            value={String(pendingSubjects.length)}
            hint={overdueCount ? `${overdueCount} overdue` : "None overdue"}
            icon={ClipboardList}
            alert={overdueCount > 0}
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

        <div id="schedule" className="grid scroll-mt-28 items-start gap-5 lg:grid-cols-2">
          <SectionCard id="important-dates" icon={CalendarDays} title="Important Dates" count={upcomingCount}>
            <EditableDates dates={dates} today={today} query={query} />
          </SectionCard>
          <SectionCard id="out-of-town" icon={Plane} title="Out of Town" count={away.length}>
            <EditableVacations people={away} today={today} query={query} />
          </SectionCard>
          <SectionCard id="pending-subjects" icon={ClipboardList} title="Pending Subjects" count={pendingSubjects.length}>
            <PendingList rows={pendingSubjects} today={today} query={query} />
          </SectionCard>
          <SectionCard id="completions" icon={Scale} title="Completions" count={notaryOptions.length}>
            <CompletionList rows={notaryOptions} today={today} query={query} />
          </SectionCard>
          <SectionCard id="outstanding-notary" icon={Scale} title="Outstanding Notary" count={outstandingNotary.length}>
            <NotaryList rows={outstandingNotary} today={today} query={query} />
          </SectionCard>
        </div>

        <RecentSubmissions />

        <section id="actions" className="min-w-0 scroll-mt-28">
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-[#0B1F3A]">Actions</h2>
          <ActionBoard
            query={query}
            listings={shownListings}
            listingsFailed={listingsFailed}
            pendingSubjects={pendingSubjects}
            outstandingNotary={outstandingNotary}
            notaryOptions={notaryOptions.map((row) => row.address).filter(Boolean)}
          />
        </section>

        <section id="current-listings" className={`${cardClass} min-w-0 scroll-mt-24 p-4 sm:p-6`}>
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-[#e8eef6] px-3 py-2">
            <div className="flex items-center gap-2.5">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
                <Home className="size-5" aria-hidden />
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-[#0B1F3A]">Current Listings</h2>
            </div>
            <span className="text-base font-semibold text-[#0B1F3A] tabular-nums">{shownListings.length}</span>
          </div>
          <ListingsCard listings={shownListings} error={listingsFailed ? listingsError : null} />
        </section>

        <section className={`${cardClass} min-w-0 p-4 sm:p-6`}>
          <h2 className="rounded-xl bg-[#e8eef6] px-3 py-3 text-lg font-semibold tracking-tight text-[#0B1F3A]">Quick Links</h2>
          <div className="mt-4 flex w-full min-w-0 gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {quickLinks.map((link, index) => {
              const Icon = linkIcons[index] ?? FolderOpen;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-[#6b7c90] bg-white px-4 text-base font-semibold text-[#0B1F3A] transition hover:border-[#0B1F3A] hover:bg-[#e8eef6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2"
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
