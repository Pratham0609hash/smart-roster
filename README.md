# Smart Roster Management System

A browser-based tool for planning monthly rosters across multiple brands, processes and pods. It generates a roster, checks it against coverage rules, flags what it cannot fix, and lets an operations manager edit and re-check without rebuilding everything by hand.

- Live app: https://smart-roster-jade.vercel.app/
- Repo: https://github.com/Pratham0609hash/smart-roster
## What it does

- Keeps a central set of employees, pods, pod leads, brands, processes and assignments. All of it is editable from the Setup page, nothing is hardcoded.
- Each process has its own operating calendar (365 days, every day except public holidays, or Monday to Saturday except public holidays), a minimum coverage, and optional per-weekday overrides.
- Generates a monthly roster for everyone, using weekly offs, public holidays, approved leaves and comp-offs, and process coverage.
- Checks the roster and lists every problem with a plain-language message and suggestions.
- Views at company, pod, brand, process and employee level. The employee view is a month calendar.
- A coverage heatmap (working / required for every process on every day).
- Manual edits: click any cell to change its status. The cell gets locked, and the issues recompute straight away.
- Change handling: report a leave, see the gap it creates, ask for a fix, apply it, and the roster is re-checked.
- CSV export, light and dark mode, and a banner that warns when Setup data changed after the roster was generated.

## Running it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000. To run the tests and a production build:

```bash
npx vitest run
npm run build
```

There is no backend and no API keys. `.env.example` is empty on purpose. All data lives in the browser (localStorage), and the Reset to sample data button on the Setup page restores the original data.

## Trying it in two minutes

1. Open Setup, click Reset to sample data.
2. Open Roster, click Generate roster. You should see 4 errors, all for Urban Nest (more on that below).
3. Click Suggest fix on one of them. It proposes a named cover, and Apply re-checks the roster.
4. Click Load demo scenario. This puts the Urban Nest owner on leave on 14 Dec and shows a new gap. Suggest fix again.
5. Switch View to Employee and pick someone to see their calendar.
6. Back in Setup, add a floater to Urban Nest / CS under Assignments, regenerate, and the single-point-of-failure warning and most of that brand's gaps go away. A few can remain, because the floater needs a weekly off too.

## Sample data

- 32 employees in 4 pods (each with a lead), 24 brands, 32 processes, 44 assignments.
- 3 employees are floaters, used as backup resources.
- 18 of the 24 brands (75%) have exactly one dedicated employee handling all of their processes. Three of those also have a floater as backup. I aimed for about 80% and landed on 75%, and I would rather say that than adjust the numbers.
- The other 6 brands have 2 to 4 people. Some split processes between them (Candid Cotton, RiverRose), some share people across brands (Citrus Loom, Indigo Petals), and two have a shared process that needs two people on peak days (Aster & Oak with 3 people, Monsoon Harvest with 4). Monsoon Harvest is above the 2 to 3 the brief mentions, I kept it as a larger-team case.
- A few employees work on two brands.
- Urban Nest is the deliberate trouble case: one employee (Vihaan Reddy), a 365-day Customer Support process, and no backup.
- Holidays are Christmas Day and one sample company holiday in December 2026. Other months have none until you add them in Setup, Holidays. Approved leaves and comp-offs: 3 in the seed.

## How it is built

- Next.js 14 (App Router), TypeScript, Tailwind CSS.
- Zustand for state, persisted to localStorage.
- Vitest for the scheduling tests.
- Deployed on Vercel from the main branch.

All scheduling logic is in `lib/scheduling` as plain TypeScript functions with no React in them, so it can be tested alone:

| File | Job |
|---|---|
| `dates.ts` | month days, weekday, ISO week start, cell keys |
| `coverage.ts` | is a process operating on a date, how many people it needs, who is assigned |
| `validate.ts` | the validator: takes a roster and returns issues |
| `generate.ts` | builds a roster and returns it together with the remaining issues |
| `suggest.ts` | proposes ranked fixes for a coverage gap |

The pages and components (`app/`, `components/`) only call these functions and display what comes back. Issues are never stored. They are recomputed from the roster on every change, so a manual edit and a freshly generated roster are judged by exactly the same code.

## Assumptions

- Days of the week are numbered Monday = 0 to Sunday = 6, everywhere (preferred off days, coverage overrides, the engine). Dates are plain `YYYY-MM-DD` strings handled in UTC to avoid timezone surprises.
- A weekly off means at least one non-working day in every full Monday to Sunday week inside the month. Partial weeks at the start and end of a month are not checked for this, but the 6-day limit below covers them.
- Nobody works more than 6 days in a row. The day before the month starts is assumed to be a rest day.
- An employee shows PH on a holiday only if none of their processes operate that day. If one of their processes runs on that holiday (a 365-day process, say), they are working.
- If none of an employee's processes operate on a day (for example a Sunday for Monday to Saturday processes), that day is a weekly off. Most processes are Monday to Saturday, so this is why many people end up with Sunday off.
- Approved leaves and comp-offs are locked cells that the generator never changes. Pending ones are ignored.
- Single-assignee processes are Monday to Saturday in the sample data, because one person cannot be on a seven-day process and also get a weekly off. Urban Nest is the one exception, on purpose.
- Floaters are the first choice for backup, and people from the same pod are the second choice.
- Weekly off wins over coverage (see question 4 below).
- Holidays are configurable but only the December 2026 sample holidays ship with the data.

## Hard rules and soft preferences

Hard (an error if broken): required coverage on operating days, at least one weekly off in a full week, no more than 6 days in a row. Approved leaves are always respected.

Soft (a warning if broken): an employee's preferred off weekday and spreading offs across days. Coverage always beats a preference.

Issue types the validator reports:

| Code | Severity | Meaning |
|---|---|---|
| NO_COVERAGE | error | a process needs people on a day and nobody assigned is working |
| UNDERSTAFFED | error | some are working, but fewer than required |
| NO_WEEKLY_OFF | error | an employee has no day off in a full week |
| TOO_MANY_CONSECUTIVE_DAYS | error | more than 6 working days in a row |
| SINGLE_POINT_OF_FAILURE | warning | a process that needs weekend coverage has one assignee and no backup |
| PREFERENCE_VIOLATED | warning | a preferred off day was missed in more than half the full weeks (reported once per employee) |

## Results on the sample data (December 2026)

| Issue | Count |
|---|---|
| NO_COVERAGE | 4 (Urban Nest, 6, 13, 20 and 27 Dec, which are Sundays) |
| UNDERSTAFFED | 0 |
| NO_WEEKLY_OFF | 0 |
| TOO_MANY_CONSECUTIVE_DAYS | 0 |
| SINGLE_POINT_OF_FAILURE | 1 (Urban Nest) |
| PREFERENCE_VIOLATED | 18 |

The 4 errors are the gap I left in on purpose. The sole Urban Nest employee gets a weekly off, nobody else is assigned, so the process is uncovered on those days. The app reports it instead of hiding it.

## Things that went wrong while building (and what I changed)

I did not trust the first version because the tests were passing, so I ran the generator on the full sample data and looked at the output. It showed 22 consecutive-day errors, 12 missing weekly offs and 59 preference warnings. The cause was that weekly offs were placed one week at a time, which ignored runs of working days that cross week boundaries (1 December 2026 is a Tuesday, so the first week is partial). I added a final pass that scans every 7-day window, and I changed the preference check to report once per employee. That took the first two to zero and the third to about 18.

Later I found that 13 of the 18 remaining errors came from my own sample data. Two processes needed two people every day but only had two assignees, so neither could ever take a day off. No generator can fix that, so the correct fix was in the data: those processes now need two people only on Saturday and Sunday.

I also found that I had mixed up weekday numbering between the engine (Monday = 0) and some of my UI labels (Sunday = 0). The engine was consistent, so I fixed the labels instead of changing the engine and its tests.

## Tools

I used AI coding assistants for parts of the implementation, as the brief allows. The data model, the scheduling rules and the trade-offs below were my decisions, and I checked the engine against its output on the full sample data rather than relying on the tests alone. I'm happy to walk through any part of it.

## Tests

`npx vitest run` runs 10 tests. They cover the validator, the generator and the fix suggestions. Examples: an all-working month produces NO_WEEKLY_OFF and TOO_MANY_CONSECUTIVE_DAYS, a lone owner on a 365-day process gives NO_COVERAGE instead of a silent success, locked cells are never overwritten, approved leaves show up as leaves, and a floater cover for an Urban Nest Sunday is offered and clears that issue without creating new errors.

## Known limitations

- Data is stored in the browser. Each person who opens the app has their own copy, and clearing site data resets it.
- The Suggest fix button takes one to two seconds, because it simulates every candidate against the whole month. It shows a "Finding fixes" message while it works.
- Weekly offs are spread out with a penalty for crowded days, but I did not build a proper fairness rotation, for example sharing Sunday offs evenly over several months. Because most processes are closed on Sundays, many people end up with Sunday as their off.
- There is no login, approval workflow or notification system.
- It plans one month at a time and does not look at the neighbouring month when checking runs of working days.
- The roster is not regenerated automatically after a Setup change. A banner tells the manager it is out of date.

## Tell us how you think

### 1. How did you model employees, brands, processes, pods and their relationships?

I kept the entities separate and put all the flexibility in one link table. Employees, brands, processes and pods are plain records, and the only connection between a person and work is an assignment (employee id, process id). That makes it many-to-many with no special cases: one person can cover several processes and brands, and one process can have several people. A process belongs to a brand and carries its own rules (calendar type, minimum coverage, weekday overrides). Pods group employees and brands, and each pod lead is an employee. A floater is an ordinary employee with a flag.

The decision I care most about is keeping two things apart that the brief says are different: the process's operating calendar (a property of the process) and the person's working schedule (a roster cell for each employee and date). Because of that, a seven-day process can exist alongside people who each get a weekly off, and the gap between the two is exactly what the validator reports.

### 2. How does your system generate a roster and determine whether it satisfies the constraints?

Generation has four steps. First it fixes what is not negotiable: locked cells, approved leaves and comp-offs, public holidays where none of a person's processes operate, and days when all of their processes are closed. Second it places weekly offs one week at a time, starting with the most constrained people (the ones with the fewest possible backups). Each candidate day is scored: a heavy penalty for every person missing from any of their processes, a small bonus for spare capacity, a bonus for their preferred day, and a penalty for days that already have many offs. Third it scans every 7-day window to remove runs longer than six days, including across week boundaries. Fourth it tries moving weekly offs within the same week to repair coverage gaps, and keeps a move only if the total error count drops.

Validity is decided by a separate pure function, the validator, which takes any roster and returns issues. The generator uses it, and so does every manual edit and every suggested fix, so there is exactly one definition of a valid roster. Issues are recomputed each time and never stored, so they cannot go stale.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

With no special code paths. Both are just assignments, and the validator counts how many assigned people are working on each process each day. A single-resource brand is a brand whose processes all point to one person. What differs is the risk, so I added one dedicated check: if a process needs weekend or near-daily coverage and has a single assignee and no backup, the validator raises a single-point-of-failure warning even when the roster currently looks fine, because any leave will break it. For multi-employee brands the same coverage counts apply, plus per-weekday minimums (for example two people needed on Saturday and Sunday). In the sample data, 18 of the 24 brands have exactly one dedicated employee (75%), and 3 of those also have a floater as backup.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

The day is flagged as a NO_COVERAGE error. The message names the brand, process, date and weekday and says who is not working and why, for example Vihaan Reddy on leave. The suggestions list floaters and same-pod employees who are free that day. Suggest fix then simulates each candidate against the whole month and returns ranked, named options, such as "Zoya Qureshi covers Urban Nest CS on that date and her off moves to another day that week". The cover is chosen so it creates no new weekly-off or consecutive-day problem. The manager applies one, and the roster is re-checked immediately.

For the weekly-off case I made a deliberate trade-off: the lone employee still gets their weekly off, and the gap is flagged. Forcing someone to work seven days in a row to make the numbers look clean is worse than showing an honest gap. Urban Nest in the sample data is built to show this: four Sundays are reported as uncovered, and Suggest fix offers a floater cover for each of them.

### 5. How does your system handle conflicting requirements or insufficient staffing?

It never returns an invalid roster silently. Anything it cannot satisfy comes back as an issue with a severity, a plain-language message and suggestions. Hard rules (coverage, weekly offs, the six-day limit, approved leaves) always beat soft ones (preferred off days, spreading offs), so when they collide the preference loses and appears as a warning.

Some problems are structural. A process that needs two people every day and has exactly two assignees can never give either of them a day off, whatever the algorithm does. The system reports that as understaffing instead of hiding it. I ran into this in my own sample data, 13 of the 18 remaining errors came from two such processes, and I fixed it in the data by requiring two people only on peak days. When Suggest fix finds nothing that reduces errors, it says "Needs manager decision: no backup available" instead of offering a swap that only moves the problem.

### 6. Which parts did you automate, and which did you leave under human control?

Automated: the first draft of the roster, weekly-off placement, repair of gaps that can be repaired by moving offs, all validation, and ranking of possible fixes. Under human control: whether and when to generate, approving leaves (pending leaves are ignored), every cell edit, and every suggested fix, which is applied only on a click. Manual edits are locked, so regenerating never undoes them.

Two choices were deliberate. The system never pulls an unassigned person onto a process by itself, it only proposes it. And it does not regenerate automatically after a Setup change. It shows a banner instead, because an automatic re-plan could quietly move days off that the manager has already communicated. A roster decides real people's days off, so I wanted a person to be the one who commits a change.

### 7. If the company doubled its team and brand count, what would you change?

The scheduling logic and the data model would mostly carry over. The infrastructure would not. Data would move from browser storage to Postgres, with users and roles. Generation and fix suggestions would run on a server, because simulating every candidate against a whole month gets slow as people and processes grow. The first optimisation would be incremental validation, so a candidate swap only re-checks the affected processes, employees and weeks instead of the whole month. The grid would need row virtualisation and server-side filtering. I would add a real fairness model, so weekly offs rotate over several months. And I would plan per pod, so each pod lead owns their own roster and the operations manager reviews the combined result.

### 8. If you had one more week, what would you improve first?

The speed of Suggest fix, because it is the one place the app feels slow, and incremental validation is a contained change that the existing tests would protect. Next would be an approval flow (pod lead proposes, operations manager publishes) with a change log, then fairness across months, then re-planning only the affected week when a leave arrives. I would also widen the tests. I tested December 2026 thoroughly, but months that start on other weekdays, weeks with several holidays, and people on three or more brands deserve their own cases.






