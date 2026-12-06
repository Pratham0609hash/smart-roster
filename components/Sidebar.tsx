"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/setup", label: "Setup", hint: "Employees, brands, rules" },
  { href: "/roster", label: "Roster", hint: "Generate and edit" },
  { href: "/issues", label: "Issues", hint: "Conflicts and gaps" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-neutral-200 bg-white">
      <div className="px-4 py-5">
        <p className="text-lg font-semibold tracking-tight">Smart Roster</p>
        <p className="text-xs text-neutral-500">Brands, processes and pods</p>
      </div>
      <nav className="flex flex-col gap-1 px-3">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                active ? "bg-blue-600 text-white" : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              <span className="block">{link.label}</span>
              <span className={`block text-xs font-normal ${active ? "text-blue-100" : "text-neutral-500"}`}>
                {link.hint}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
