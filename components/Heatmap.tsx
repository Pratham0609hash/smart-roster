'use client';
import { useMemo } from 'react';
import { cellKey, daysInMonth, holidaySet, requiredCoverage, staffByProcess } from '@/lib/scheduling';
import type { Config, Roster } from '@/lib/types';

interface Props {
  config: Config;
  roster: Roster;
  month: string;
  processIds: string[];
}

export default function Heatmap({ config, roster, month, processIds }: Props) {
  const days = useMemo(() => daysInMonth(month), [month]);
  const rows = useMemo(() => {
    const holidays = holidaySet(config);
    const staff = staffByProcess(config);
    const brandName = new Map(config.brands.map((b) => [b.id, b.name]));
    return config.processes
      .filter((p) => processIds.includes(p.id))
      .map((p) => {
        const assigned = staff.get(p.id) ?? [];
        const cells = days.map((d) => {
          const required = requiredCoverage(p, d, holidays);
          let actual = 0;
          for (const e of config.employees) {
            const c = roster[cellKey(e.id, d)];
            if (c?.status === 'WORK' && (assigned.includes(e.id) || c.coverProcessId === p.id)) actual++;
          }
          return { required, actual };
        });
        return { id: p.id, label: `${brandName.get(p.brandId) ?? p.brandId} / ${p.name}`, cells };
      });
  }, [config, roster, days, processIds]);

  return (
    <div className="max-h-[60vh] overflow-auto rounded border">
      <table className="border-separate border-spacing-0 text-xs">
        <thead>
          <tr>
            <th className="sticky left-0 top-0 z-30 min-w-[180px] border-b border-r bg-gray-100 px-2 py-1 text-left">
              Brand / Process
            </th>
            {days.map((d) => (
              <th key={d} className="sticky top-0 z-20 min-w-[34px] border-b bg-gray-100 px-1 py-1">
                {Number(d.slice(8))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="sticky left-0 z-10 whitespace-nowrap border-b border-r bg-white px-2 py-1">{r.label}</td>
              {r.cells.map((c, i) => {
                let cls = 'bg-gray-50 text-gray-400';
                let text = '-';
                if (c.required > 0) {
                  text = `${c.actual}/${c.required}`;
                  cls =
                    c.actual < c.required
                      ? 'bg-red-500 text-white font-semibold'
                      : c.actual === c.required
                      ? 'bg-green-300'
                      : 'bg-green-100';
                }
                return (
                  <td key={i} className={`border-b border-l px-1 py-1 text-center ${cls}`}>
                    {text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
