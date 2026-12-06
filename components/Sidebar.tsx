"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRosterStore } from "@/lib/store";

const links = [
  { href: "/setup", label: "Setup" },
  { href: "/roster", label: "Roster" },
  { href: "/issues", label: "Issues" },
];

export function Sidebar() {
  const pathname = usePathname();
  const resetToSample = useRosterStore((state) => state.resetToSample);

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-neutral-200 bg-white">
      <div className="px-4 py-5">
        <p className="text-lg font-semibold tracking-tight">Smart Roster</p>
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                active ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto p-3">
        <button
          type="button"
          onClick={resetToSample}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
        >
          Reset to sample data
        </button>
      </div>
    </aside>
  );
}
