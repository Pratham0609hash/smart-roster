'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRosterStore } from '@/lib/store';
import { cellKey, daysInMonth, validateRoster } from '@/lib/scheduling';
import IssuesPanel from '@/components/IssuesPanel';

export default function IssuesPage() {
  const { config, roster, month, setRoster } = useRosterStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [severity, setSeverity] = useState('all');
  const [brandId, setBrandId] = useState('all');

  const all = useMemo(() => {
    const days = daysInMonth(month);
    const has = config.employees.some((e) => days.some((d) => roster[cellKey(e.id, d)]));
    return has ? validateRoster(roster, config, month) : [];
  }, [roster, config, month]);

  const shown = all.filter(
    (i) => (severity === 'all' || i.severity === severity) && (brandId === 'all' || i.brandId === brandId)
  );

  if (!mounted) return <div className="p-6">Loading...</div>;

  return (
    <div className="space-y-3 p-4">
      <h1 className="text-xl font-bold">Issues for {month}</h1>
      <div className="flex gap-2 text-sm">
        <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="rounded border px-2 py-1">
          <option value="all">All severities</option>
          <option value="error">Errors</option>
          <option value="warning">Warnings</option>
        </select>
        <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className="rounded border px-2 py-1">
          <option value="all">All brands</option>
          {config.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <span className="py-1">{shown.length} shown</span>
      </div>
      {all.length === 0 && <p className="text-gray-500">No roster generated yet, or no issues. Generate one on the Roster page.</p>}
      <IssuesPanel issues={shown} config={config} roster={roster} month={month} onApply={(r) => setRoster(r)} />
    </div>
  );
}
