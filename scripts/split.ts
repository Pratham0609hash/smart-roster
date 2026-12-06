import { seedConfig as c } from '../lib/seed';
const floaters = new Set(c.employees.filter((e) => e.isFloater).map((e) => e.id));
const name = (id: string) => c.employees.find((e) => e.id === id)?.name + (floaters.has(id) ? ' (floater)' : '');
let singleDedicated = 0;
for (const b of c.brands) {
  const pids = new Set(c.processes.filter((p) => p.brandId === b.id).map((p) => p.id));
  const emps = [...new Set(c.assignments.filter((a) => pids.has(a.processId)).map((a) => a.employeeId))];
  const dedicated = emps.filter((e) => !floaters.has(e));
  if (dedicated.length === 1) singleDedicated++;
  if (emps.length > 1) console.log(b.name + ': ' + emps.length + ' total, ' + dedicated.length + ' dedicated -> ' + emps.map(name).join(', '));
}
console.log('Brands with exactly 1 dedicated (non-floater) employee: ' + singleDedicated + ' of ' + c.brands.length);
