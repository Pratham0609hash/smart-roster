'use client';
import { useMemo } from 'react';
import { cellKey, daysInMonth, weekday } from '@/lib/scheduling';
import type { CellStatus, Config, Roster } from '@/lib/types';

interface Props {
  config: Config;
  roster: Roster;
  month: string;
  employeeId: string;
}

const COLOR: Record<CellStatus, string> = {
  WORK: 'bg-green-200 text-green-900',
  WO: 'bg-gray-300 text-gray-800',
  PH: 'bg-blue-200 text-blue-900',
  LEAVE: 'bg-orange-300 text-orange-900',
  COMPOFF: 'bg-purple-300 text-purple-900',
};
const FULL: Record<CellStatus, string> = {
  WORK: 'Working',
  WO: 'Weekly off',
  PH: 'Public holiday',
  LEAVE: 'Leave',
  COMPOFF: 'Comp-off',
};
const HEAD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function EmployeeCalendar({ config, roster, month, employeeId }: Props) {
  const emp = config.employees.find((e) => e.id === employeeId);
  const days = useMemo(() => daysInMonth(month), [month]);

  const data = useMemo(() => {
    const holidayName = new Map(config.holidays.map((h) => [h.date, h.name]));
    const counts: Record<CellStatus, number> = { WORK: 0, WO: 0, PH: 0, LEAVE: 0, COMPOFF: 0 };
    const cells = days.map((d) => {
      const c = roster[cellKey(employeeId, d)];
      if (c) counts[c.status]++;
      return { date: d, cell: c, holiday: holidayName.get(d) };
    });
    return { cells, counts };
  }, [config, roster, days, employeeId]);

  const brandName = new Map(config.brands.map((b) => [b.id, b.name]));
  const procName = new Map(config.processes.map((p) => [p.id, p]));
  const assigned = config.assignments
    .filter((a) => a.employeeId === employeeId)
    .map((a) => procName.get(a.processId))
    .filter((p) => !!p);

  if (!emp) return null;

  const offset = weekday(days[0]); // engine weekday: 0 = Monday
  const blanks = Array.from({ length: offset }, (_, i) => i);
  const podName = config.pods.find((p) => p.id === emp.podId)?.name ?? '';

  return (
    <section className="rounded border p-3">
      <h2 className="font-semibold">
        {emp.name}
        {emp.isFloater ? ' (floater)' : ''} <span className="font-normal text-gray-500">- {podName}</span>
      </h2>
      <p className="mt-1 text-xs text-gray-600">
        Assigned to:{' '}
        {assigned.length
          ? assigned.map((p) => `${brandName.get(p!.brandId)} / ${p!.name} (${p!.calendarType})`).join('; ')
          : 'no processes'}
      </p>
      <p className="mt-1 text-xs text-gray-600">
        Preferred off day(s):{' '}
        {emp.preferredOffDays.length
          ? emp.preferredOffDays.map((d) => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][d]).join(', ')
          : 'none'}
      </p>

      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        {(Object.keys(COLOR) as CellStatus[]).map((s) => (
          <span key={s} className={`rounded px-2 py-0.5 ${COLOR[s]}`}>
            {FULL[s]}: {data.counts[s]}
          </span>
        ))}
      </div>

      <div className="mt-3 grid max-w-3xl grid-cols-7 gap-1 text-xs">
        {HEAD.map((h) => (
          <div key={h} className="py-1 text-center font-semibold text-gray-600">
            {h}
          </div>
        ))}
        {blanks.map((b) => (
          <div key={'b' + b} />
        ))}
        {data.cells.map(({ date, cell, holiday }) => (
          <div
            key={date}
            className={`min-h-[64px] rounded border p-1 ${cell ? COLOR[cell.status] : 'bg-white text-gray-400'}`}
          >
            <div className="flex justify-between">
              <span className="font-semibold">{Number(date.slice(8))}</span>
              {cell?.locked && <span title="Locked (manual edit or approved leave)">•</span>}
            </div>
            <div>{cell ? FULL[cell.status] : 'No roster'}</div>
            {holiday && <div className="font-medium">{holiday}</div>}
            {cell?.coverProcessId && (
              <div className="italic">
                Covering {procName.get(cell.coverProcessId)?.name ?? 'another process'}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

