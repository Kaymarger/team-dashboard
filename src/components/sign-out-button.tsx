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
        className="inline-flex h-11 items-center rounded-full border border-[#5A7190] bg-[#111C33] px-4 text-sm font-medium text-[#F1F5F9] transition hover:bg-[#1E3A5F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1222]"
      >
        Sign out
      </button>
    </form>
  );
}
