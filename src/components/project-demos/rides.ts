export const rides = [
  {
    id: "early",
    destination: "Noida Sector 62",
    time: "08:10",
    driver: "Kavya",
    seats: 2,
  },
  {
    id: "metro",
    destination: "Noida Electronic City",
    time: "08:40",
    driver: "Ishaan",
    seats: 1,
  },
  {
    id: "late",
    destination: "Noida Sector 62",
    time: "09:15",
    driver: "Riya",
    seats: 3,
  },
] as const;
type Ride = (typeof rides)[number];
type RideId = Ride["id"];
type Decision = "pending" | "approved" | "declined";
type Request = { ride: RideId; rider: string; status: Decision };
export type Action = {
  ride: RideId;
  rider: string;
  kind: "request" | "cancel" | "approve" | "decline";
};
export const initialRequests: Request[] = [
  { ride: "metro", rider: "Kabir", status: "pending" },
];

export function available(ride: Ride, requests: Request[]) {
  return (
    ride.seats -
    requests.filter((r) => r.ride === ride.id && r.status === "approved").length
  );
}

export function updateRequests(current: Request[], action: Action): Request[] {
  const ride = rides.find((item) => item.id === action.ride);
  if (!ride) return current;
  const request = current.find(
    (r) => r.ride === action.ride && r.rider === action.rider,
  );
  const others = current.filter((row) => row !== request);
  if (action.kind === "cancel") return others;
  if (action.kind === "request") {
    if (
      available(ride, current) <= 0 ||
      (request && request.status !== "declined")
    )
      return current;
    return [
      ...others,
      { ride: ride.id, rider: action.rider, status: "pending" },
    ];
  }
  if (
    request?.status !== "pending" ||
    (action.kind === "approve" && available(ride, current) <= 0)
  )
    return current;
  return current.map((r) =>
    r !== request
      ? r
      : { ...r, status: action.kind === "approve" ? "approved" : "declined" },
  );
}
