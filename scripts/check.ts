import { seedConfig } from "../lib/seed";
import { generateRoster } from "../lib/scheduling/generate";

const { issues } = generateRoster(seedConfig, "2026-12");

const grouped = new Map<string, { errors: number; warnings: number }>();
for (const issue of issues) {
  const count = grouped.get(issue.code) ?? { errors: 0, warnings: 0 };
  if (issue.severity === "error") count.errors++;
  else count.warnings++;
  grouped.set(issue.code, count);
}

console.log("Issue counts grouped by code:");
for (const [code, count] of Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`${code}: ${count.errors} errors, ${count.warnings} warnings`);
}

console.log("\nFirst 10 error messages:");
issues
  .filter((issue) => issue.severity === "error")
  .slice(0, 10)
  .forEach((issue, index) => console.log(`${index + 1}. ${issue.message}`));

console.log("\nEmployees with NO_WEEKLY_OFF or TOO_MANY_CONSECUTIVE_DAYS:");
const affectedIds = new Set(
  issues
    .filter((issue) => issue.code === "NO_WEEKLY_OFF" || issue.code === "TOO_MANY_CONSECUTIVE_DAYS")
    .map((issue) => issue.employeeId)
    .filter((id): id is string => !!id),
);
for (const employee of seedConfig.employees) {
  if (!affectedIds.has(employee.id)) continue;
  const employeeIssues = issues.filter(
    (issue) => issue.employeeId === employee.id &&
      (issue.code === "NO_WEEKLY_OFF" || issue.code === "TOO_MANY_CONSECUTIVE_DAYS"),
  );
  const codes = new Map<string, number>();
  for (const issue of employeeIssues) codes.set(issue.code, (codes.get(issue.code) ?? 0) + 1);
  console.log(`${employee.name} (${employee.id}) — ${Array.from(codes.entries()).map(([code, count]) => `${code}:${count}`).join(", ")}`);

  const processIds = seedConfig.assignments
    .filter((assignment) => assignment.employeeId === employee.id)
    .map((assignment) => assignment.processId);
  for (const processId of processIds) {
    const process = seedConfig.processes.find((item) => item.id === processId);
    if (!process) continue;
    const assignees = seedConfig.assignments.filter((assignment) => assignment.processId === processId).length;
    console.log(`  Process ${process.name} (${process.id}), calendarType=${process.calendarType}, assignees=${assignees}`);
  }
}

const urbanNestSpof = issues.some(
  (issue) => issue.code === "SINGLE_POINT_OF_FAILURE" && issue.brandId === "b1",
);
console.log(`\nUrban Nest has SINGLE_POINT_OF_FAILURE: ${urbanNestSpof}`);

const noCoverageOtherBrand = issues.some(
  (issue) => issue.code === "NO_COVERAGE" && issue.brandId !== "b1",
);
console.log(`Any NO_COVERAGE issue exists for a brand other than Urban Nest: ${noCoverageOtherBrand}`);

const urbanNestNoCoverage = issues.filter(
  (issue) => issue.code === "NO_COVERAGE" && issue.brandId === "b1",
);
console.log(`Urban Nest NO_COVERAGE issue dates: ${urbanNestNoCoverage.map((issue) => issue.date).filter(Boolean).join(", ") || "none"}`);
