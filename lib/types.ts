export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export type Day = (typeof DAYS)[number];

export type Employee = {
  id: string;
  name: string;
  role: string;
  maxHours: number;
  unavailable: Day[];
};

export type Shift = {
  id: string;
  day: Day;
  start: string;
  end: string;
  role: string;
  required: number;
};

export type Assignment = {
  shiftId: string;
  employeeId: string;
};

export type IssueKind = "unfilled" | "unavailable" | "role" | "hours" | "overlap";

export type Issue = {
  id: string;
  kind: IssueKind;
  message: string;
};
