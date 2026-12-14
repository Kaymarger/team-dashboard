"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";

export function CopyLink({ href, label }: { href: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="inline-flex h-11 overflow-hidden rounded-full border border-[#1c1c1c] bg-white">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 text-sm font-medium text-[#1c1c1c] transition hover:bg-[#1c1c1c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a] focus-visible:ring-inset"
      >
        <ExternalLink className="size-3.5" aria-hidden />
        {label}
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1 border-l border-[#1c1c1c] px-2.5 text-xs font-medium text-[#1c1c1c] transition hover:bg-[#f6f3ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a8875a] focus-visible:ring-inset"
        aria-label={copied ? `${label} link copied` : `Copy ${label} link`}
      >
        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
