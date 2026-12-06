export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type Day = (typeof DAYS)[number];

export type CalendarType =
  | "ALL_365"
  | "ALL_EXCEPT_PH"
  | "MON_SAT_EXCEPT_PH";

export type CellStatus = "WORK" | "WO" | "PH" | "LEAVE" | "COMPOFF";

export type Pod = {
  id: string;
  name: string;
  leadEmployeeId: string;
};

export type Employee = {
  id: string;
  name: string;
  podId: string;
  preferredOffDays: number[];
  isFloater: boolean;
};

export type Brand = {
  id: string;
  name: string;
  podId: string;
};

export type Process = {
  id: string;
  brandId: string;
  name: string;
  calendarType: CalendarType;
  minCoverage: number;
  coverageByWeekday?: Partial<Record<number, number>>;
};

export type Assignment = {
  employeeId: string;
  processId: string;
};

export type Holiday = {
  date: string;
  name: string;
};

export type Leave = {
  id: string;
  employeeId: string;
  date: string;
  type: "LEAVE" | "COMPOFF";
  status: "APPROVED" | "PENDING";
};

export type RosterCell = {
  employeeId: string;
  date: string;
  status: CellStatus;
  locked: boolean;
  coverProcessId?: string;
};

export type Roster = Record<string, RosterCell>;

export type Config = {
  pods: Pod[];
  employees: Employee[];
  brands: Brand[];
  processes: Process[];
  assignments: Assignment[];
  holidays: Holiday[];
  leaves: Leave[];
};

export type IssueCode =
  | "NO_COVERAGE"
  | "UNDERSTAFFED"
  | "NO_WEEKLY_OFF"
  | "TOO_MANY_CONSECUTIVE_DAYS"
  | "SINGLE_POINT_OF_FAILURE"
  | "PREFERENCE_VIOLATED";

export type Issue = {
  id: string;
  severity: "error" | "warning";
  code: IssueCode;
  brandId?: string;
  processId?: string;
  employeeId?: string;
  date?: string;
  message: string;
  suggestions: string[];
};

