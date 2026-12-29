export type Review = "Pending" | "Escalated" | "Dismissed";
export type Attendance = {
  events: ("Check-in" | "Check-out")[];
  review: Review | null;
  notice: string;
};
export const emptyDay: Attendance = { events: [], review: null, notice: "" };

export function recordScan(
  state: Attendance,
  action: "match" | "unknown" | "checkout" | "escalate" | "dismiss",
): Attendance {
  switch (action) {
    case "match":
      if (state.events.length)
        return {
          ...state,
          notice:
            "Check-in already recorded for today. No second entry was added.",
        };
      return {
        ...state,
        events: ["Check-in"],
        notice: "Match found. The check-in is in the register.",
      };
    case "checkout":
      if (state.events.length !== 1) return state;
      return {
        ...state,
        events: [...state.events, "Check-out"],
        notice: "Sam checked out at 17:21. The shift is complete.",
      };
    case "unknown":
      if (state.review)
        return {
          ...state,
          notice: "This scan already has a case. No duplicate was created.",
        };
      return {
        ...state,
        review: "Pending",
        notice:
          "Needs review. An unknown scan was added to the review queue. No attendance entry was created.",
      };
    case "escalate":
    case "dismiss":
      if (state.review !== "Pending") return state;
      return action === "escalate"
        ? {
            ...state,
            review: "Escalated",
            notice:
              "Flagged for supervisor review in this sample. No message was sent.",
          }
        : {
            ...state,
            review: "Dismissed",
            notice: "Case closed. No attendance entry was created.",
          };
  }
}

export const times = { "Check-in": "09:02", "Check-out": "17:21" };
export function exportRegister(day: Attendance) {
  return [
    "Employee ID,Employee,Date,Time,Event",
    ...day.events.map(
      (event) => `EMP-104,Sam Rao,2026-04-09,${times[event]},${event}`,
    ),
  ].join("\r\n");
}
