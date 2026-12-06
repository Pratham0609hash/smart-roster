'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRosterStore } from '@/lib/store';
import { cellKey, daysInMonth, generateRoster, validateRoster, weekday } from '@/lib/scheduling';
import type { CellStatus, Issue, Roster } from '@/lib/types';
import Heatmap from '@/components/Heatmap';
import IssuesPanel from '@/components/IssuesPanel';
import EmployeeCalendar from '@/components/EmployeeCalendar';

const STATUSES: CellStatus[] = ['WORK', 'WO', 'PH', 'LEAVE', 'COMPOFF'];
const LABEL: Record<CellStatus, string> = { WORK: 'W', WO: 'WO', PH: 'PH', LEAVE: 'L', COMPOFF: 'CO' };
const COLOR: Record<CellStatus, string> = {
  WORK: 'bg-green-200 text-green-900',
  WO: 'bg-gray-300 text-gray-800',
  PH: 'bg-blue-200 text-blue-900',
  LEAVE: 'bg-orange-300 text-orange-900',
  COMPOFF: 'bg-purple-300 text-purple-900',
};
const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
type View = 'company' | 'pod' | 'brand' | 'process' | 'employee';

export default function RosterPage() {
  const { config, roster, month, setRoster, setMonth, updateConfig } = useRosterStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [view, setView] = useState<View>('company');
  const [value, setValue] = useState('');
  const [editing, setEditing] = useState<{ empId: string; date: string } | null>(null);
  const [highlight, setHighlight] = useState<{ empId: string; date: string } | null>(null);
  const [leaveForm, setLeaveForm] = useState({ empId: '', from: '', to: '', type: 'LEAVE' as 'LEAVE' | 'COMPOFF' });
  const [message, setMessage] = useState('');
  const [genSig, setGenSig] = useState<string | null>(null);
  const sig = useMemo(() => JSON.stringify(config), [config]);

  const days = useMemo(() => daysInMonth(month), [month]);
  const hasRoster = useMemo(
    () => config.employees.some((e) => days.some((d) => roster[cellKey(e.id, d)])),
    [config, roster, days]
  );
  const issues: Issue[] = useMemo(
    () => (hasRoster ? validateRoster(roster, config, month) : []),
    [hasRoster, roster, config, month]
  );
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;

  const valueOptions = useMemo(() => {
    switch (view) {
      case 'pod': return config.pods.map((p) => ({ id: p.id, name: p.name }));
      case 'brand': return config.brands.map((b) => ({ id: b.id, name: b.name }));
      case 'process': {
        const bn = new Map(config.brands.map((b) => [b.id, b.name]));
        return config.processes.map((p) => ({ id: p.id, name: `${bn.get(p.brandId)} / ${p.name}` }));
      }
      case 'employee': return config.employees.map((e) => ({ id: e.id, name: e.name }));
      default: return [];
    }
  }, [view, config]);

  const { visEmps, visProcIds } = useMemo(() => {
    let emps = config.employees;
    let procs = config.processes;
    const empsOf = (pids: Set<string>) =>
      new Set(config.assignments.filter((a) => pids.has(a.processId)).map((a) => a.employeeId));
    if (value) {
      if (view === 'pod') {
        emps = emps.filter((e) => e.podId === value);
        const bids = new Set(config.brands.filter((b) => b.podId === value).map((b) => b.id));
        procs = procs.filter((p) => bids.has(p.brandId));
      } else if (view === 'brand') {
        procs = procs.filter((p) => p.brandId === value);
        const s = empsOf(new Set(procs.map((p) => p.id)));
        emps = emps.filter((e) => s.has(e.id));
      } else if (view === 'process') {
        procs = procs.filter((p) => p.id === value);
        const s = empsOf(new Set([value]));
        emps = emps.filter((e) => s.has(e.id));
      } else if (view === 'employee') {
        emps = emps.filter((e) => e.id === value);
        const ids = new Set(config.assignments.filter((a) => a.employeeId === value).map((a) => a.processId));
        procs = procs.filter((p) => ids.has(p.id));
      }
    }
    return { visEmps: emps, visProcIds: procs.map((p) => p.id) };
  }, [config, view, value]);

  const podName = (id: string) => config.pods.find((p) => p.id === id)?.name ?? '';

  function generate() {
    const locked: Roster = Object.fromEntries(Object.entries(roster).filter(([, c]) => c.locked));
    setRoster(generateRoster(config, month, locked).roster);
    setGenSig(sig);
    setMessage('Roster generated.');
  }

  function setCell(empId: string, date: string, status: CellStatus) {
    setRoster({ ...roster, [cellKey(empId, date)]: { employeeId: empId, date, status, locked: true } });
    setEditing(null);
  }

  function reportLeave() {
    const { empId, from, to, type } = leaveForm;
    if (!empId || !from || !to || to < from) { setMessage('Pick an employee and a valid date range.'); return; }
    if (!hasRoster) { setMessage('Generate a roster first.'); return; }
    const next = { ...roster };
    const newLeaves: { id: string; employeeId: string; date: string; type: 'LEAVE' | 'COMPOFF'; status: 'APPROVED' }[] = [];
    for (const d of daysInMonth(month)) {
      if (d >= from && d <= to) {
        next[cellKey(empId, d)] = { employeeId: empId, date: d, status: type, locked: true };
        newLeaves.push({ id: crypto.randomUUID(), employeeId: empId, date: d, type, status: 'APPROVED' });
      }
    }
    setRoster(next);
    updateConfig((c) => ({ ...c, leaves: [...c.leaves, ...newLeaves] }));
    setMessage(`${newLeaves.length} day(s) of ${type} recorded. Check the issues panel for new gaps.`);
  }

  function loadDemo() {
    const brand = config.brands.find((b) => b.name === 'Urban Nest');
    if (!brand) { setMessage('Urban Nest brand not found in the data.'); return; }
    const pids = new Set(config.processes.filter((p) => p.brandId === brand.id).map((p) => p.id));
    const owner = config.assignments.find((a) => pids.has(a.processId))?.employeeId;
    if (!owner) return;
    const date = '2026-12-14';
    const leaves = config.leaves.some((l) => l.employeeId === owner && l.date === date)
      ? config.leaves
      : [...config.leaves, { id: crypto.randomUUID(), employeeId: owner, date, type: 'LEAVE' as const, status: 'APPROVED' as const }];
    const newConfig = { ...config, leaves };
    updateConfig(() => newConfig);
    setMonth('2026-12');
    setRoster(generateRoster(newConfig, '2026-12').roster);
    setMessage('Demo loaded: the Urban Nest owner is on leave on 14 Dec. Look at the red issues, then click Suggest fix.');
  }

  function exportCsv() {
    const rows = [['Employee', 'Pod', ...days]];
    for (const e of visEmps) {
      rows.push([e.name, podName(e.podId), ...days.map((d) => {
        const s = roster[cellKey(e.id, d)]?.status;
        return s ? LABEL[s] : '';
      })]);
    }
    const csv = rows.map((r) => r.map((x) => `"${x}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `roster-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function locate(issue: Issue) {
    const empId =
      issue.employeeId ?? config.assignments.find((a) => a.processId === issue.processId)?.employeeId;
    if (!empId) return;
    const date = issue.date ?? days[0];
    setView('company');
    setValue('');
    setHighlight({ empId, date });
    setTimeout(() => {
      document.getElementById(`cell-${empId}-${date}`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    }, 100);
  }

  if (!mounted) return <div className="p-6">Loading...</div>;

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">Roster</h1>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded border px-2 py-1" />
        <button onClick={generate} className="rounded bg-blue-600 px-3 py-1 text-white">Generate roster</button>
        <button onClick={loadDemo} className="rounded bg-purple-600 px-3 py-1 text-white">Load demo scenario</button>
        <button onClick={exportCsv} disabled={!hasRoster} className="rounded border px-3 py-1 disabled:opacity-40">Export CSV</button>
        <span className="rounded bg-red-600 px-2 py-1 text-sm text-white">{errors} errors</span>
        <span className="rounded bg-amber-500 px-2 py-1 text-sm text-white">{warnings} warnings</span>
      </div>
      {message && <p className="rounded bg-blue-50 p-2 text-sm">{message}</p>}
      {hasRoster && genSig !== null && genSig !== sig && (
        <p className="rounded border border-amber-400 bg-amber-50 p-2 text-sm">Setup data changed since this roster was generated. Click Generate roster to refresh it. Your locked cells are kept.</p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">View:</span>
        <select value={view} onChange={(e) => { setView(e.target.value as View); setValue(''); }} className="rounded border px-2 py-1">
          <option value="company">Company</option>
          <option value="pod">Pod</option>
          <option value="brand">Brand</option>
          <option value="process">Process</option>
          <option value="employee">Employee</option>
        </select>
        {view !== 'company' && (
          <select value={value} onChange={(e) => setValue(e.target.value)} className="rounded border px-2 py-1">
            <option value="">All</option>
            {valueOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        )}
        <span className="ml-4 flex flex-wrap gap-1">
          {STATUSES.map((s) => (
            <span key={s} className={`rounded px-2 py-0.5 text-xs ${COLOR[s]}`}>{LABEL[s]} = {s}</span>
          ))}
          <span className="text-xs text-gray-600">• = locked (manual / approved leave)</span>
        </span>
      </div>

      {editing && (
        <div className="flex flex-wrap items-center gap-2 rounded border bg-yellow-50 p-2 text-sm">
          <span>
            {config.employees.find((e) => e.id === editing.empId)?.name} on {editing.date}:
          </span>
          {STATUSES.map((s) => (
            <button key={s} className={`rounded px-2 py-1 ${COLOR[s]}`} onClick={() => setCell(editing.empId, editing.date, s)}>
              {s}
            </button>
          ))}
          <button className="ml-2 rounded border bg-white px-2 py-1" onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}

      {hasRoster && view === 'employee' && value && <EmployeeCalendar config={config} roster={roster} month={month} employeeId={value} />}
      {!hasRoster ? (
        <div className="rounded border border-dashed p-10 text-center text-gray-500">No roster yet, click Generate.</div>
      ) : (
        <div className="max-h-[65vh] overflow-auto rounded border">
          <table className="border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 min-w-[120px] md:min-w-[170px] border-b border-r bg-gray-100 px-2 py-1 text-left">Employee</th>
                {days.map((d) => {
                  const wd = weekday(d);
                  return (
                    <th key={d} className={`sticky top-0 z-20 min-w-[34px] border-b px-1 py-1 ${wd === 5 || wd === 6 ? 'bg-amber-100' : 'bg-gray-100'}`}>
                      <div>{Number(d.slice(8))}</div>
                      <div className="font-normal text-gray-500">{WD[wd]}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visEmps.map((e) => (
                <tr key={e.id}>
                  <td className="sticky left-0 z-10 whitespace-nowrap border-b border-r bg-white px-2 py-1">
                    <div className="font-medium">{e.name}{e.isFloater ? ' (floater)' : ''}</div>
                    <div className="text-gray-500">{podName(e.podId)}</div>
                  </td>
                  {days.map((d) => {
                    const c = roster[cellKey(e.id, d)];
                    const hl = highlight?.empId === e.id && highlight?.date === d;
                    return (
                      <td
                        key={d}
                        id={`cell-${e.id}-${d}`}
                        onClick={() => setEditing({ empId: e.id, date: d })}
                        title={c?.coverProcessId ? 'Covering another process' : undefined}
                        className={`cursor-pointer border-b border-l px-1 py-1 text-center ${c ? COLOR[c.status] : 'bg-white'} ${hl ? 'outline outline-2 outline-red-600' : ''}`}
                      >
                        {c ? LABEL[c.status] : ''}
                        {c?.locked && <span className="ml-0.5">•</span>}
                        {c?.coverProcessId && <span className="ml-0.5">*</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="rounded border p-3">
        <h2 className="mb-2 font-semibold">Report leave / comp-off</h2>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select value={leaveForm.empId} onChange={(e) => setLeaveForm({ ...leaveForm, empId: e.target.value })} className="rounded border px-2 py-1">
            <option value="">Employee...</option>
            {config.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <input type="date" value={leaveForm.from} onChange={(e) => setLeaveForm({ ...leaveForm, from: e.target.value, to: leaveForm.to || e.target.value })} className="rounded border px-2 py-1" />
          <span>to</span>
          <input type="date" value={leaveForm.to} onChange={(e) => setLeaveForm({ ...leaveForm, to: e.target.value })} className="rounded border px-2 py-1" />
          <select value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value as 'LEAVE' | 'COMPOFF' })} className="rounded border px-2 py-1">
            <option value="LEAVE">Leave</option>
            <option value="COMPOFF">Comp-off</option>
          </select>
          <button onClick={reportLeave} className="rounded bg-orange-500 px-3 py-1 text-white">Report</button>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Coverage heatmap (working / required)</h2>
        {hasRoster ? (
          <Heatmap config={config} roster={roster} month={month} processIds={visProcIds} />
        ) : (
          <p className="text-sm text-gray-500">Generate a roster to see coverage.</p>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Issues ({issues.length})</h2>
        <IssuesPanel issues={issues} config={config} roster={roster} month={month} onLocate={locate} onApply={(r) => { setRoster(r); setMessage('Fix applied. Issues re-validated.'); }} />
      </section>
    </div>
  );
}






