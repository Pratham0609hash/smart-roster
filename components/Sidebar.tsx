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
    <aside className="flex w-full shrink-0 flex-col border-b border-neutral-200 bg-white md:w-56 md:border-b-0 md:border-r">
      <div className="px-4 py-3 md:py-5">
        <p className="text-lg font-semibold tracking-tight">Smart Roster</p>
        <p className="hidden text-xs text-neutral-500 md:block">Brands, processes and pods</p>
      </div>
      <nav className="flex flex-row gap-1 px-3 pb-3 md:flex-col md:pb-0">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex-1 rounded-md px-3 py-2 text-center text-sm font-medium md:flex-none md:text-left ${
                active ? "bg-blue-600 text-white" : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              <span className="block">{link.label}</span>
              <span className={`hidden text-xs font-normal md:block ${active ? "text-blue-100" : "text-neutral-500"}`}>
                {link.hint}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
