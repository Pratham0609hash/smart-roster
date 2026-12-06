'use client';
import { useEffect, useState } from 'react';
import { useRosterStore } from '@/lib/store';
import type { CalendarType, Config, Employee, Process } from '@/lib/types';

const TABS = ['Employees', 'Pods', 'Brands', 'Processes', 'Assignments', 'Holidays', 'Leaves'] as const;
type Tab = (typeof TABS)[number];
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CAL: CalendarType[] = ['ALL_365', 'ALL_EXCEPT_PH', 'MON_SAT_EXCEPT_PH'];
const inp = 'rounded border px-2 py-1 text-sm';
const th = 'border-b px-2 py-1 text-left font-semibold';
const td = 'border-b px-2 py-1 align-top';
const bAdd = 'rounded bg-blue-600 px-3 py-1 text-sm text-white';
const bEdit = 'mr-1 rounded bg-gray-600 px-2 py-1 text-xs text-white';
const bDel = 'rounded bg-red-600 px-2 py-1 text-xs text-white';

interface Ctx {
  config: Config;
  update: (fn: (c: Config) => Config) => void;
}

function Form({ children, onSave, onCancel, editing }: { children: React.ReactNode; onSave: () => void; onCancel: () => void; editing: boolean }) {
  return (
    <div className="mb-3 flex flex-wrap items-end gap-2 rounded border bg-gray-50 p-3">
      {children}
      <button className={bAdd} onClick={onSave}>{editing ? 'Save changes' : 'Add'}</button>
      {editing && <button className="rounded border bg-white px-3 py-1 text-sm" onClick={onCancel}>Cancel</button>}
    </div>
  );
}

function Lbl({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-gray-600">
      {text}
      {children}
    </label>
  );
}

/* ---------------- Employees ---------------- */
function EmployeesTab({ config, update }: Ctx) {
  const blank = { name: '', podId: config.pods[0]?.id ?? '', prefs: [] as number[], floater: false };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const podName = (id: string) => config.pods.find((p) => p.id === id)?.name ?? '-';

  function save() {
    if (!form.name.trim() || !form.podId) { window.alert('Name and pod are required.'); return; }
    const data = {
      name: form.name.trim(),
      podId: form.podId,
      preferredOffDays: [...form.prefs].sort((a, b) => a - b),
      isFloater: form.floater,
    };
    update((c) => ({
      ...c,
      employees: editId
        ? c.employees.map((e) => (e.id === editId ? { ...e, ...data } : e))
        : [...c.employees, { id: crypto.randomUUID(), ...data }],
    }));
    setForm(blank);
    setEditId(null);
  }

  function remove(e: Employee) {
    const leads = config.pods.filter((p) => p.leadEmployeeId === e.id);
    if (leads.length) {
      window.alert(e.name + ' is the lead of ' + leads.map((p) => p.name).join(', ') + '. Change the pod lead first.');
      return;
    }
    const n = config.assignments.filter((a) => a.employeeId === e.id).length;
    if (!window.confirm('Delete ' + e.name + '? This also removes ' + n + ' assignment(s) and their leaves.')) return;
    update((c) => ({
      ...c,
      employees: c.employees.filter((x) => x.id !== e.id),
      assignments: c.assignments.filter((a) => a.employeeId !== e.id),
      leaves: c.leaves.filter((l) => l.employeeId !== e.id),
    }));
  }

  return (
    <div>
      <Form onSave={save} editing={!!editId} onCancel={() => { setForm(blank); setEditId(null); }}>
        <Lbl text="Name"><input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Lbl>
        <Lbl text="Pod">
          <select className={inp} value={form.podId} onChange={(e) => setForm({ ...form, podId: e.target.value })}>
            {config.pods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Lbl>
        <Lbl text="Preferred off days (soft)">
          <span className="flex gap-1">
            {WD.map((d, i) => (
              <label key={d} className="flex items-center gap-0.5 text-xs">
                <input
                  type="checkbox"
                  checked={form.prefs.includes(i)}
                  onChange={(e) => setForm({ ...form, prefs: e.target.checked ? [...form.prefs, i] : form.prefs.filter((x) => x !== i) })}
                />
                {d}
              </label>
            ))}
          </span>
        </Lbl>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={form.floater} onChange={(e) => setForm({ ...form, floater: e.target.checked })} />
          Floater (backup)
        </label>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Name</th><th className={th}>Pod</th><th className={th}>Preferred off</th><th className={th}>Floater</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {config.employees.map((e) => (
            <tr key={e.id}>
              <td className={td}>{e.name}{config.pods.some((p) => p.leadEmployeeId === e.id) ? ' (pod lead)' : ''}</td>
              <td className={td}>{podName(e.podId)}</td>
              <td className={td}>{e.preferredOffDays.map((d) => WD[d]).join(', ') || '-'}</td>
              <td className={td}>{e.isFloater ? 'Yes' : ''}</td>
              <td className={td}>
                <button className={bEdit} onClick={() => { setEditId(e.id); setForm({ name: e.name, podId: e.podId, prefs: e.preferredOffDays, floater: e.isFloater }); }}>Edit</button>
                <button className={bDel} onClick={() => remove(e)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Pods ---------------- */
function PodsTab({ config, update }: Ctx) {
  const blank = { name: '', lead: config.employees[0]?.id ?? '' };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const empName = (id: string) => config.employees.find((e) => e.id === id)?.name ?? '-';

  function save() {
    if (!form.name.trim() || !form.lead) { window.alert('Pod name and lead are required.'); return; }
    const data = { name: form.name.trim(), leadEmployeeId: form.lead };
    update((c) => ({
      ...c,
      pods: editId ? c.pods.map((p) => (p.id === editId ? { ...p, ...data } : p)) : [...c.pods, { id: crypto.randomUUID(), ...data }],
    }));
    setForm(blank);
    setEditId(null);
  }

  function remove(id: string, name: string) {
    const emps = config.employees.filter((e) => e.podId === id).length;
    const brs = config.brands.filter((b) => b.podId === id).length;
    if (emps || brs) {
      window.alert(name + ' still has ' + emps + ' employee(s) and ' + brs + ' brand(s). Move them to another pod first.');
      return;
    }
    if (!window.confirm('Delete pod ' + name + '?')) return;
    update((c) => ({ ...c, pods: c.pods.filter((p) => p.id !== id) }));
  }

  return (
    <div>
      <Form onSave={save} editing={!!editId} onCancel={() => { setForm(blank); setEditId(null); }}>
        <Lbl text="Pod name"><input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Lbl>
        <Lbl text="Pod lead">
          <select className={inp} value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })}>
            {config.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Lbl>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Pod</th><th className={th}>Lead</th><th className={th}>Employees</th><th className={th}>Brands</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {config.pods.map((p) => (
            <tr key={p.id}>
              <td className={td}>{p.name}</td>
              <td className={td}>{empName(p.leadEmployeeId)}</td>
              <td className={td}>{config.employees.filter((e) => e.podId === p.id).length}</td>
              <td className={td}>{config.brands.filter((b) => b.podId === p.id).length}</td>
              <td className={td}>
                <button className={bEdit} onClick={() => { setEditId(p.id); setForm({ name: p.name, lead: p.leadEmployeeId }); }}>Edit</button>
                <button className={bDel} onClick={() => remove(p.id, p.name)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Brands ---------------- */
function BrandsTab({ config, update }: Ctx) {
  const blank = { name: '', podId: config.pods[0]?.id ?? '' };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const podName = (id: string) => config.pods.find((p) => p.id === id)?.name ?? '-';

  function save() {
    if (!form.name.trim() || !form.podId) { window.alert('Brand name and pod are required.'); return; }
    const data = { name: form.name.trim(), podId: form.podId };
    update((c) => ({
      ...c,
      brands: editId ? c.brands.map((b) => (b.id === editId ? { ...b, ...data } : b)) : [...c.brands, { id: crypto.randomUUID(), ...data }],
    }));
    setForm(blank);
    setEditId(null);
  }

  function remove(id: string, name: string) {
    const procs = config.processes.filter((p) => p.brandId === id);
    const pids = new Set(procs.map((p) => p.id));
    const asg = config.assignments.filter((a) => pids.has(a.processId)).length;
    if (!window.confirm('Delete ' + name + '? This also removes ' + procs.length + ' process(es) and ' + asg + ' assignment(s).')) return;
    update((c) => ({
      ...c,
      brands: c.brands.filter((b) => b.id !== id),
      processes: c.processes.filter((p) => p.brandId !== id),
      assignments: c.assignments.filter((a) => !pids.has(a.processId)),
    }));
  }

  return (
    <div>
      <Form onSave={save} editing={!!editId} onCancel={() => { setForm(blank); setEditId(null); }}>
        <Lbl text="Brand name"><input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Lbl>
        <Lbl text="Pod">
          <select className={inp} value={form.podId} onChange={(e) => setForm({ ...form, podId: e.target.value })}>
            {config.pods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Lbl>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Brand</th><th className={th}>Pod</th><th className={th}>Processes</th><th className={th}>Employees</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {config.brands.map((b) => {
            const pids = new Set(config.processes.filter((p) => p.brandId === b.id).map((p) => p.id));
            const emps = new Set(config.assignments.filter((a) => pids.has(a.processId)).map((a) => a.employeeId));
            return (
              <tr key={b.id}>
                <td className={td}>{b.name}</td>
                <td className={td}>{podName(b.podId)}</td>
                <td className={td}>{pids.size}</td>
                <td className={td}>{emps.size}{emps.size === 1 ? ' (single)' : ''}</td>
                <td className={td}>
                  <button className={bEdit} onClick={() => { setEditId(b.id); setForm({ name: b.name, podId: b.podId }); }}>Edit</button>
                  <button className={bDel} onClick={() => remove(b.id, b.name)}>Delete</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Processes ---------------- */
function ProcessesTab({ config, update }: Ctx) {
  const blank = { brandId: config.brands[0]?.id ?? '', name: '', cal: 'ALL_EXCEPT_PH' as CalendarType, min: '1', ov: ['', '', '', '', '', '', ''] };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const brandName = (id: string) => config.brands.find((b) => b.id === id)?.name ?? '-';

  function save() {
    const min = Number(form.min);
    if (!form.brandId || !form.name.trim() || !Number.isInteger(min) || min < 1) {
      window.alert('Brand, process name and a whole-number minimum coverage (1 or more) are required.');
      return;
    }
    const ov: Partial<Record<number, number>> = {};
    form.ov.forEach((v, i) => {
      if (v.trim() !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0) ov[i] = Number(v);
    });
    const data = {
      brandId: form.brandId,
      name: form.name.trim(),
      calendarType: form.cal,
      minCoverage: min,
      coverageByWeekday: Object.keys(ov).length ? ov : undefined,
    };
    update((c) => ({
      ...c,
      processes: editId
        ? c.processes.map((p) => (p.id === editId ? { ...p, ...data } : p))
        : [...c.processes, { id: crypto.randomUUID(), ...data }],
    }));
    setForm(blank);
    setEditId(null);
  }

  function remove(p: Process) {
    const n = config.assignments.filter((a) => a.processId === p.id).length;
    if (!window.confirm('Delete ' + brandName(p.brandId) + ' / ' + p.name + '? This also removes ' + n + ' assignment(s).')) return;
    update((c) => ({
      ...c,
      processes: c.processes.filter((x) => x.id !== p.id),
      assignments: c.assignments.filter((a) => a.processId !== p.id),
    }));
  }

  return (
    <div>
      <Form onSave={save} editing={!!editId} onCancel={() => { setForm(blank); setEditId(null); }}>
        <Lbl text="Brand">
          <select className={inp} value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
            {config.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Lbl>
        <Lbl text="Process (CS, ACC, NDR...)"><input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Lbl>
        <Lbl text="Operating calendar">
          <select className={inp} value={form.cal} onChange={(e) => setForm({ ...form, cal: e.target.value as CalendarType })}>
            {CAL.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Lbl>
        <Lbl text="Min coverage"><input className={inp + ' w-20'} type="number" min={1} value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} /></Lbl>
        <Lbl text="Weekday overrides (blank = use min)">
          <span className="flex gap-1">
            {WD.map((d, i) => (
              <span key={d} className="flex flex-col items-center text-xs">
                {d}
                <input
                  className="w-12 rounded border px-1 py-1 text-sm"
                  type="number"
                  min={0}
                  value={form.ov[i]}
                  onChange={(e) => setForm({ ...form, ov: form.ov.map((x, j) => (j === i ? e.target.value : x)) })}
                />
              </span>
            ))}
          </span>
        </Lbl>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Brand / Process</th><th className={th}>Calendar</th><th className={th}>Min</th><th className={th}>Overrides</th><th className={th}>Staff</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {config.processes.map((p) => (
            <tr key={p.id}>
              <td className={td}>{brandName(p.brandId)} / {p.name}</td>
              <td className={td}>{p.calendarType}</td>
              <td className={td}>{p.minCoverage}</td>
              <td className={td}>
                {p.coverageByWeekday && Object.keys(p.coverageByWeekday).length
                  ? Object.entries(p.coverageByWeekday).map(([d, v]) => WD[Number(d)] + '=' + v).join(', ')
                  : '-'}
              </td>
              <td className={td}>{config.assignments.filter((a) => a.processId === p.id).length}</td>
              <td className={td}>
                <button
                  className={bEdit}
                  onClick={() => {
                    setEditId(p.id);
                    setForm({
                      brandId: p.brandId,
                      name: p.name,
                      cal: p.calendarType,
                      min: String(p.minCoverage),
                      ov: [0, 1, 2, 3, 4, 5, 6].map((i) => String(p.coverageByWeekday?.[i] ?? '')),
                    });
                  }}
                >
                  Edit
                </button>
                <button className={bDel} onClick={() => remove(p)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Assignments ---------------- */
function AssignmentsTab({ config, update }: Ctx) {
  const [empId, setEmpId] = useState(config.employees[0]?.id ?? '');
  const [procId, setProcId] = useState(config.processes[0]?.id ?? '');
  const [filter, setFilter] = useState('');
  const empName = (id: string) => config.employees.find((e) => e.id === id)?.name ?? id;
  const brandName = (id: string) => config.brands.find((b) => b.id === id)?.name ?? '-';
  const procLabel = (id: string) => {
    const p = config.processes.find((x) => x.id === id);
    return p ? brandName(p.brandId) + ' / ' + p.name : id;
  };

  function add() {
    if (!empId || !procId) return;
    if (config.assignments.some((a) => a.employeeId === empId && a.processId === procId)) {
      window.alert('That employee is already assigned to this process.');
      return;
    }
    update((c) => ({ ...c, assignments: [...c.assignments, { employeeId: empId, processId: procId }] }));
  }

  const rows = config.assignments.filter(
    (a) => !filter || (empName(a.employeeId) + ' ' + procLabel(a.processId)).toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div>
      <Form onSave={add} editing={false} onCancel={() => {}}>
        <Lbl text="Employee">
          <select className={inp} value={empId} onChange={(e) => setEmpId(e.target.value)}>
            {config.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Lbl>
        <Lbl text="Process">
          <select className={inp} value={procId} onChange={(e) => setProcId(e.target.value)}>
            {config.processes.map((p) => <option key={p.id} value={p.id}>{procLabel(p.id)}</option>)}
          </select>
        </Lbl>
      </Form>
      <input className={inp + ' mb-2'} placeholder="Filter by name, brand or process" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Employee</th><th className={th}>Brand / Process</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.employeeId + '|' + a.processId}>
              <td className={td}>{empName(a.employeeId)}</td>
              <td className={td}>{procLabel(a.processId)}</td>
              <td className={td}>
                <button
                  className={bDel}
                  onClick={() => update((c) => ({ ...c, assignments: c.assignments.filter((x) => !(x.employeeId === a.employeeId && x.processId === a.processId)) }))}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Holidays ---------------- */
function HolidaysTab({ config, update }: Ctx) {
  const blank = { date: '', name: '' };
  const [form, setForm] = useState(blank);
  const [editDate, setEditDate] = useState<string | null>(null);

  function save() {
    if (!form.date || !form.name.trim()) { window.alert('Date and name are required.'); return; }
    if (form.date !== editDate && config.holidays.some((h) => h.date === form.date)) {
      window.alert('A holiday already exists on that date.');
      return;
    }
    const h = { date: form.date, name: form.name.trim() };
    update((c) => ({
      ...c,
      holidays: editDate ? c.holidays.map((x) => (x.date === editDate ? h : x)) : [...c.holidays, h],
    }));
    setForm(blank);
    setEditDate(null);
  }

  return (
    <div>
      <Form onSave={save} editing={!!editDate} onCancel={() => { setForm(blank); setEditDate(null); }}>
        <Lbl text="Date"><input className={inp} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Lbl>
        <Lbl text="Holiday name"><input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Lbl>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Date</th><th className={th}>Name</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {[...config.holidays].sort((a, b) => a.date.localeCompare(b.date)).map((h) => (
            <tr key={h.date}>
              <td className={td}>{h.date}</td>
              <td className={td}>{h.name}</td>
              <td className={td}>
                <button className={bEdit} onClick={() => { setEditDate(h.date); setForm({ date: h.date, name: h.name }); }}>Edit</button>
                <button className={bDel} onClick={() => update((c) => ({ ...c, holidays: c.holidays.filter((x) => x.date !== h.date) }))}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Leaves / comp-offs ---------------- */
function LeavesTab({ config, update }: Ctx) {
  const blank = { empId: config.employees[0]?.id ?? '', date: '', type: 'LEAVE' as 'LEAVE' | 'COMPOFF', status: 'APPROVED' as 'APPROVED' | 'PENDING' };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const empName = (id: string) => config.employees.find((e) => e.id === id)?.name ?? id;

  function save() {
    if (!form.empId || !form.date) { window.alert('Employee and date are required.'); return; }
    const data = { employeeId: form.empId, date: form.date, type: form.type, status: form.status };
    update((c) => ({
      ...c,
      leaves: editId ? c.leaves.map((l) => (l.id === editId ? { ...l, ...data } : l)) : [...c.leaves, { id: crypto.randomUUID(), ...data }],
    }));
    setForm(blank);
    setEditId(null);
  }

  return (
    <div>
      <p className="mb-2 text-xs text-gray-600">Only APPROVED entries are used by the generator. Pending ones are ignored.</p>
      <Form onSave={save} editing={!!editId} onCancel={() => { setForm(blank); setEditId(null); }}>
        <Lbl text="Employee">
          <select className={inp} value={form.empId} onChange={(e) => setForm({ ...form, empId: e.target.value })}>
            {config.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Lbl>
        <Lbl text="Date"><input className={inp} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Lbl>
        <Lbl text="Type">
          <select className={inp} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'LEAVE' | 'COMPOFF' })}>
            <option value="LEAVE">Leave</option>
            <option value="COMPOFF">Comp-off</option>
          </select>
        </Lbl>
        <Lbl text="Status">
          <select className={inp} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'APPROVED' | 'PENDING' })}>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
          </select>
        </Lbl>
      </Form>
      <table className="w-full text-sm">
        <thead><tr><th className={th}>Employee</th><th className={th}>Date</th><th className={th}>Type</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
        <tbody>
          {[...config.leaves].sort((a, b) => a.date.localeCompare(b.date)).map((l) => (
            <tr key={l.id}>
              <td className={td}>{empName(l.employeeId)}</td>
              <td className={td}>{l.date}</td>
              <td className={td}>{l.type}</td>
              <td className={td}>{l.status}</td>
              <td className={td}>
                <button className={bEdit} onClick={() => { setEditId(l.id); setForm({ empId: l.employeeId, date: l.date, type: l.type, status: l.status }); }}>Edit</button>
                <button className={bDel} onClick={() => update((c) => ({ ...c, leaves: c.leaves.filter((x) => x.id !== l.id) }))}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function SetupPage() {
  const { config, updateConfig, reset } = useRosterStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [tab, setTab] = useState<Tab>('Employees');

  if (!mounted) return <div className="p-6">Loading...</div>;
  const ctx: Ctx = { config, update: updateConfig };

  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">Setup</h1>
        <span className="text-sm text-gray-600">
          {config.employees.length} employees, {config.brands.length} brands, {config.processes.length} processes, {config.assignments.length} assignments
        </span>
        <button
          className="ml-auto rounded border bg-white px-3 py-1 text-sm"
          onClick={() => { if (window.confirm('Reset all data and the roster to the sample data?')) reset(); }}
        >
          Reset to sample data
        </button>
      </div>
      <p className="rounded bg-blue-50 p-2 text-sm">
        Changes save automatically. After editing data, go to the Roster page and click Generate roster so the schedule reflects it.
      </p>
      <div className="flex flex-wrap gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={'px-3 py-1 text-sm ' + (tab === t ? 'border-b-2 border-blue-600 font-semibold text-blue-700' : 'text-gray-600')}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="max-h-[70vh] overflow-auto">
        {tab === 'Employees' && <EmployeesTab {...ctx} />}
        {tab === 'Pods' && <PodsTab {...ctx} />}
        {tab === 'Brands' && <BrandsTab {...ctx} />}
        {tab === 'Processes' && <ProcessesTab {...ctx} />}
        {tab === 'Assignments' && <AssignmentsTab {...ctx} />}
        {tab === 'Holidays' && <HolidaysTab {...ctx} />}
        {tab === 'Leaves' && <LeavesTab {...ctx} />}
      </div>
    </div>
  );
}

