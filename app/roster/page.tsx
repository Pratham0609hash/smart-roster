"use client";

import { compareShifts } from "@/lib/scheduling";
import { useRosterStore } from "@/lib/store";

export default function RosterPage() {
  const employees = useRosterStore((state) => state.employees);
  const shifts = useRosterStore((state) => state.shifts);
  const assignments = useRosterStore((state) => state.assignments);
  const generate = useRosterStore((state) => state.generate);
  const ordered = [...shifts].sort(compareShifts);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Roster</h1>
          <p className="mt-1 text-sm text-neutral-600">Assignments produced from the current setup.</p>
        </div>
        <button
          type="button"
          onClick={generate}
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Generate roster
        </button>
      </header>
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Day</th>
              <th className="px-4 py-2 font-medium">Time</th>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Assigned</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((shift) => {
              const names = assignments
                .filter((assignment) => assignment.shiftId === shift.id)
                .map((assignment) => employees.find((employee) => employee.id === assignment.employeeId)?.name)
                .filter((name): name is string => Boolean(name));
              const short = names.length < shift.required;
              return (
                <tr key={shift.id} className="border-t border-neutral-100">
                  <td className="px-4 py-2">{shift.day}</td>
                  <td className="px-4 py-2">
                    {shift.start}–{shift.end}
                  </td>
                  <td className="px-4 py-2">{shift.role}</td>
                  <td className={`px-4 py-2 ${short ? "text-red-700" : ""}`}>
                    {names.length}/{shift.required}
                    {names.length > 0 ? ` · ${names.join(", ")}` : ""}
                  </td>
                </tr>
              );
            })}
            {ordered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-neutral-500">
                  Add shifts in Setup first.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
