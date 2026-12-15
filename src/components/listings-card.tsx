"use client";

import { useId, useState } from "react";
import { ChevronDown, Home } from "lucide-react";
import { CopyLink } from "@/components/copy-link";

type ListingRow = {
  address: string;
  mls: string;
  mlsUrl: string;
  strataUrl: string;
  mediaUrl: string;
};

export function ListingsCard({
  listings,
  error,
}: {
  listings: ListingRow[];
  error: string | null;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const baseId = useId();

  if (!listings.length && error) {
    return (
      <p className="rounded-xl bg-[#3F1515] px-3 py-3 text-sm leading-relaxed text-[#FECACA]">
        Active listings could not be loaded.
      </p>
    );
  }

  if (!listings.length) {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-[#16233F] px-3 py-4">
        <Home className="mt-0.5 size-4 shrink-0 text-[#F1F5F9]" aria-hidden />
        <p className="text-base text-[#CBD5E1]">No active listings right now.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {listings.map((listing, index) => {
        const key = `${listing.mls}:${listing.address}`;
        const open = openKey === key;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        const links = [
          { label: "MLS Sheet", href: listing.mlsUrl },
          { label: "Strata Documents", href: listing.strataUrl },
          { label: "Listing Media", href: listing.mediaUrl },
        ].filter((item) => item.href.trim());
        return (
          <li key={key} className="overflow-hidden rounded-xl border border-[#5A7190] bg-[#16233F]">
            <button
              id={buttonId}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              className="flex min-h-11 w-full items-start gap-2.5 px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-inset"
              onClick={() => setOpenKey(open ? null : key)}
            >
              <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-[#93C5FD]">
                <Home className="size-4" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base leading-snug font-semibold break-words text-[#F1F5F9]">{listing.address}</span>
                {listing.mls ? <span className="mt-0.5 block text-base break-all text-[#CBD5E1]">{listing.mls}</span> : null}
              </span>
              <ChevronDown
                className={`size-4 shrink-0 text-[#CBD5E1] transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!open}
              className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden">
                <div className="flex flex-wrap gap-2 px-3 pt-1 pb-3">
                  {links.length ? (
                    links.map((item) => <CopyLink key={item.label} href={item.href} label={item.label} />)
                  ) : (
                    <span className="text-sm text-[#CBD5E1]">Not available yet</span>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
