"use client";

import { useState, type FormEvent } from "react";
import { useRosterStore } from "@/lib/store";
import { DAYS, type Day } from "@/lib/types";

const inputClass = "w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm";

export default function SetupPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Setup</h1>
        <p className="mt-1 text-sm text-neutral-600">People, roles, and the shifts that need coverage.</p>
      </header>
      <EmployeesSection />
      <ShiftsSection />
    </div>
  );
}

function EmployeesSection() {
  const employees = useRosterStore((state) => state.employees);
  const addEmployee = useRosterStore((state) => state.addEmployee);
  const removeEmployee = useRosterStore((state) => state.removeEmployee);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Server");
  const [maxHours, setMaxHours] = useState("40");
  const [unavailable, setUnavailable] = useState<Day[]>([]);
  const [error, setError] = useState("");

  function toggleDay(day: Day) {
    setUnavailable((current) => {
      const next = current.includes(day) ? current.filter((item) => item !== day) : [...current, day];
      return DAYS.filter((item) => next.includes(item));
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const hours = Number(maxHours);
    if (!name.trim() || !role.trim() || !Number.isFinite(hours) || hours <= 0) {
      setError("Enter a name, role, and a max hours value above 0.");
      return;
    }
    addEmployee({
      name: name.trim(),
      role: role.trim(),
      maxHours: hours,
      unavailable,
    });
    setName("");
    setUnavailable([]);
    setError("");
  }

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Employees</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-500">
            <tr>
              <th className="py-2 pr-3 font-medium">Name</th>
              <th className="py-2 pr-3 font-medium">Role</th>
              <th className="py-2 pr-3 font-medium">Max hours</th>
              <th className="py-2 pr-3 font-medium">Unavailable</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => (
              <tr key={employee.id} className="border-t border-neutral-100">
                <td className="py-2 pr-3">{employee.name}</td>
                <td className="py-2 pr-3">{employee.role}</td>
                <td className="py-2 pr-3">{employee.maxHours}</td>
                <td className="py-2 pr-3">{employee.unavailable.join(", ") || "None"}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => removeEmployee(employee.id)}
                    className="text-sm text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {employees.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-neutral-500">
                  No employees yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Name</span>
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Role</span>
          <input className={inputClass} value={role} onChange={(event) => setRole(event.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Max hours</span>
          <input
            className={inputClass}
            type="number"
            min={1}
            step={1}
            value={maxHours}
            onChange={(event) => setMaxHours(event.target.value)}
          />
        </label>
        <fieldset className="sm:col-span-3">
          <legend className="mb-1 text-sm text-neutral-600">Unavailable</legend>
          <div className="flex flex-wrap gap-3">
            {DAYS.map((day) => (
              <label key={day} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={unavailable.includes(day)}
                  onChange={() => toggleDay(day)}
                />
                {day}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p className="text-sm text-red-700 sm:col-span-3">{error}</p>}
        <div className="sm:col-span-3">
          <button type="submit" className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700">
            Add employee
          </button>
        </div>
      </form>
    </section>
  );
}

function ShiftsSection() {
  const shifts = useRosterStore((state) => state.shifts);
  const addShift = useRosterStore((state) => state.addShift);
  const removeShift = useRosterStore((state) => state.removeShift);
  const [day, setDay] = useState<Day>("Mon");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [role, setRole] = useState("Server");
  const [required, setRequired] = useState("1");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const count = Number(required);
    if (!role.trim() || !Number.isInteger(count) || count < 1) {
      setError("Enter a role and a whole number of people required.");
      return;
    }
    if (start >= end) {
      setError("End time must be after start time.");
      return;
    }
    addShift({ day, start, end, role: role.trim(), required: count });
    setError("");
  }

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Shifts</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-500">
            <tr>
              <th className="py-2 pr-3 font-medium">Day</th>
              <th className="py-2 pr-3 font-medium">Time</th>
              <th className="py-2 pr-3 font-medium">Role</th>
              <th className="py-2 pr-3 font-medium">Required</th>
              <th className="py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {shifts.map((shift) => (
              <tr key={shift.id} className="border-t border-neutral-100">
                <td className="py-2 pr-3">{shift.day}</td>
                <td className="py-2 pr-3">
                  {shift.start}–{shift.end}
                </td>
                <td className="py-2 pr-3">{shift.role}</td>
                <td className="py-2 pr-3">{shift.required}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => removeShift(shift.id)}
                    className="text-sm text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {shifts.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-neutral-500">
                  No shifts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-5">
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Day</span>
          <select className={inputClass} value={day} onChange={(event) => setDay(event.target.value as Day)}>
            {DAYS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Start</span>
          <input className={inputClass} type="time" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">End</span>
          <input className={inputClass} type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Role</span>
          <input className={inputClass} value={role} onChange={(event) => setRole(event.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-neutral-600">Required</span>
          <input
            className={inputClass}
            type="number"
            min={1}
            step={1}
            value={required}
            onChange={(event) => setRequired(event.target.value)}
          />
        </label>
        {error && <p className="text-sm text-red-700 sm:col-span-5">{error}</p>}
        <div className="sm:col-span-5">
          <button type="submit" className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700">
            Add shift
          </button>
        </div>
      </form>
    </section>
  );
}
