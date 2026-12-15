"use client";

import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

export function SignOutButton() {
  const pathname = usePathname();
  if (pathname === "/login" || pathname.startsWith("/login/")) return null;

  return (
    <form action={logout}>
      <button
        type="submit"
        className="inline-flex h-11 items-center rounded-full border border-[#6b7c90] bg-white px-4 text-sm font-medium text-[#0f172a] transition hover:bg-[#e8eef6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8fafc]"
      >
        Sign out
      </button>
    </form>
  );
}
