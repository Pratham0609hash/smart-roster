"use client";

import { findIssues } from "@/lib/scheduling";
import { useRosterStore } from "@/lib/store";

export default function IssuesPage() {
  const employees = useRosterStore((state) => state.employees);
  const shifts = useRosterStore((state) => state.shifts);
  const assignments = useRosterStore((state) => state.assignments);
  const issues = findIssues(employees, shifts, assignments);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Issues</h1>
        <p className="mt-1 text-sm text-neutral-600">Conflicts in the current assignments.</p>
      </header>
      {issues.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-600">
          No issues in the current roster.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {issues.map((issue) => (
            <li key={issue.id} className="rounded-lg border border-red-200 bg-white px-4 py-3 text-sm text-red-800">
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
