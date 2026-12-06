"use client";

import { useRosterStore } from "@/lib/store";

export default function IssuesPage() {
  const config = useRosterStore((state) => state.config);
  const reset = useRosterStore((state) => state.reset);

  const counts = [
    ["Employees", config.employees.length],
    ["Brands", config.brands.length],
    ["Processes", config.processes.length],
    ["Assignments", config.assignments.length],
  ] as const;

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Issues</h1>
          <p className="mt-1 text-sm text-neutral-600">Scheduling analysis is not configured yet.</p>
        </div>
        <button type="button" onClick={reset} className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50">
          Reset to sample data
        </button>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {counts.map(([label, count]) => (
          <div key={label} className="rounded-lg border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
