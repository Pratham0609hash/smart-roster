export function cellKey(employeeId: string, date: string): string {
  return `${employeeId}|${date}`;
}

export function daysInMonth(month: string): string[] {
  const [year, mon] = month.split("-").map(Number);
  const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) =>
    `${month}-${String(i + 1).padStart(2, "0")}`,
  );
}

// 0=Monday through 6=Sunday
export function weekday(date: string): number {
  const jsDay = new Date(`${date}T00:00:00Z`).getUTCDay();
  return (jsDay + 6) % 7;
}

export function weekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - weekday(date));
  return d.toISOString().slice(0, 10);
}
