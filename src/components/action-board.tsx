"use client";

import { useEffect, useId, useState } from "react";
import {
  BadgeCheck,
  BookMarked,
  BookOpen,
  Building2,
  CalendarRange,
  Camera,
  DoorOpen,
  ClipboardX,
  FileSpreadsheet,
  Files,
  Home,
  KeyRound,
  LifeBuoy,
  MessageSquareText,
  Scale,
  UserMinus,
  X,
  type LucideIcon,
} from "lucide-react";
import { CopyLink } from "@/components/copy-link";
import { CloseFormContext } from "@/components/form-feedback";
import { RequestFormPanel } from "@/components/request-forms";
import { openHouseLink } from "@/config/links";
import type { OutstandingNotary, PendingSubject } from "@/lib/sheet-tables";
import type { ScrapedListing } from "@/lib/parse-listings";

type LinkedListing = ScrapedListing & {
  mlsUrl: string;
  strataUrl: string;
  mediaUrl: string;
};

type Tile = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  href?: string;
};

const tiles: Tile[] = [
  { id: "accepted-offer", label: "Accepted Offer", description: "Record a client or property that was just accepted.", icon: BadgeCheck },
  { id: "pond", label: "Request Pond Access", description: "Ask to be added to the pond.", icon: KeyRound },
  { id: "remove-pond", label: "Remove from Pond", description: "Ask to be removed from the pond.", icon: UserMinus },
  { id: "open-house", label: "Open House Availability", description: "Open the shared availability form.", icon: DoorOpen, href: openHouseLink.href },
  { id: "buyers-guide", label: "Buyer's Guide", description: "Request printed buyer's guides.", icon: BookOpen },
  { id: "sellers-guide", label: "Seller's Guide", description: "Request printed seller's guides.", icon: BookMarked },
  { id: "feature-sheets", label: "Print Feature Sheets", description: "Request printed feature sheets.", icon: Files },
  { id: "new-listing", label: "New Listing", description: "Start the new-listing checklist.", icon: Home },
  { id: "mls", label: "MLS Sheets", description: "Open MLS sheets for active listings.", icon: FileSpreadsheet },
  { id: "strata", label: "Strata Documents", description: "Open strata documents for active listings.", icon: Building2 },
  { id: "listing-media", label: "Listing Media", description: "Open photos and media for active listings.", icon: Camera },
  { id: "notary", label: "Notary Info", description: "Send notary details for a file.", icon: Scale },
  { id: "remove-subjects", label: "Remove Subjects", description: "Record a subject removal.", icon: ClipboardX },
  { id: "vacation", label: "Submit Vacation Days", description: "Let the team know you'll be away.", icon: CalendarRange },
  { id: "meeting-topic", label: "Team Meeting Topic", description: "Suggest something for the next meeting.", icon: MessageSquareText },
  { id: "cinc-ticket", label: "Send CINC Support Ticket", description: "Tell us what isn't working in CINC.", icon: LifeBuoy },
];

const tileClass =
  "group flex min-h-11 min-w-0 flex-col items-start gap-2 rounded-xl border border-[#5A7190] bg-[#111C33] px-3 py-3 text-left shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition duration-200 hover:border-[#93C5FD] hover:bg-[#16233F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1222] sm:flex-row sm:items-center";

function fileHref(listing: LinkedListing, id: string): string {
  if (id === "mls") return listing.mlsUrl;
  if (id === "strata") return listing.strataUrl;
  return listing.mediaUrl;
}

function ListingFileDialog({
  listings,
  tileId,
  linkLabel,
}: {
  listings: LinkedListing[];
  tileId: string;
  linkLabel: string;
}) {
  if (!listings.length) {
    return <p className="text-sm text-[#CBD5E1]">No active listings right now.</p>;
  }
  return (
    <ul className="space-y-2">
      {listings.map((listing) => {
        const href = fileHref(listing, tileId).trim();
        return (
          <li
            key={`${listing.mls}:${listing.address}`}
            className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[#5A7190] bg-[#16233F] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="min-w-0 text-base font-semibold break-words text-[#F1F5F9]">{listing.address}</span>
            {href ? (
              <CopyLink href={href} label={linkLabel} />
            ) : (
              <span className="text-sm text-[#CBD5E1]">Not available yet</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ActionBoard({
  listings,
  listingsFailed,
  pendingSubjects,
  outstandingNotary,
  notaryOptions,
  query,
  today,
}: {
  listings: LinkedListing[];
  listingsFailed: boolean;
  pendingSubjects: PendingSubject[];
  outstandingNotary: OutstandingNotary[];
  notaryOptions: string[];
  query: string;
  today: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const titleId = useId();
  const q = query.trim().toLowerCase();
  const visibleTiles = tiles.filter(
    (tile) => !q || `${tile.label} ${tile.description}`.toLowerCase().includes(q),
  );
  const openTile = tiles.find((tile) => tile.id === openId && !tile.href) ?? null;
  const OpenIcon = openTile?.icon;

  useEffect(() => {
    if (!openTile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [openTile]);

  return (
    <>
      <section aria-label="Actions" className="min-w-0">
        {visibleTiles.length === 0 ? (
          <p className="text-sm text-[#CBD5E1]">No actions match that search.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 min-[520px]:grid-cols-2 lg:grid-cols-4">
            {visibleTiles.map((tile) => {
              const Icon = tile.icon;
              const inner = (
                <>
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white transition duration-200 group-hover:bg-[#1E40AF]">
                    <Icon className="size-4" strokeWidth={1.7} aria-hidden />
                  </span>
                  <span className="min-w-0 text-base leading-snug font-semibold break-words text-[#F1F5F9]">{tile.label}</span>
                </>
              );
              if (tile.href) {
                return (
                  <a
                    key={tile.id}
                    href={tile.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={tile.description}
                    className={tileClass}
                  >
                    {inner}
                  </a>
                );
              }
              return (
                <button
                  key={tile.id}
                  type="button"
                  title={tile.description}
                  className={tileClass}
                  onClick={() => setOpenId(tile.id)}
                >
                  {inner}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {openTile ? (
        <div className="fixed inset-0 z-50 flex bg-[#070E1C]/80 sm:items-center sm:justify-end sm:p-3" onClick={() => setOpenId(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="flex h-dvh w-full max-w-full flex-col bg-[#111C33] pt-[env(safe-area-inset-top)] shadow-[0_24px_80px_rgba(28,28,28,0.16)] sm:h-[calc(100dvh-1.5rem)] sm:max-w-xl sm:rounded-2xl sm:border sm:border-[#5A7190] sm:pt-0"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#5A7190] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#16233F] text-[#F1F5F9]">
                  {OpenIcon ? <OpenIcon className="size-5" strokeWidth={1.7} aria-hidden /> : null}
                </span>
                <div className="min-w-0">
                  <h2 id={titleId} className="text-lg font-semibold tracking-tight text-[#F1F5F9] sm:text-xl">
                    {openTile.label}
                  </h2>
                  <p className="mt-0.5 text-base text-[#CBD5E1]">{openTile.description}</p>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full border border-[#5A7190] px-3 text-base font-semibold text-[#F1F5F9] transition hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD]"
                onClick={() => setOpenId(null)}
                aria-label="Close"
              >
                <X className="size-4" aria-hidden />
                Close
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
              <CloseFormContext.Provider value={() => setOpenId(null)}>
                {openTile.id === "mls" || openTile.id === "strata" || openTile.id === "listing-media" ? (
                  <ListingFileDialog listings={listings} tileId={openTile.id} linkLabel={openTile.label} />
                ) : (
                  <RequestFormPanel
                    key={openTile.id}
                    formId={openTile.id}
                    listings={listings}
                    listingsFailed={listingsFailed}
                    pendingSubjects={pendingSubjects}
                    outstandingNotary={outstandingNotary}
                    notaryOptions={notaryOptions}
                    today={today}
                  />
                )}
              </CloseFormContext.Provider>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
