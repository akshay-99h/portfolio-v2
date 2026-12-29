export const MODELS = [
  { id: "coupe", label: "Coupe" },
  { id: "pickup", label: "Pickup" },
  { id: "speedster", label: "Speedster" },
] as const;

export const PAINTS = [
  { hex: "#bbcbd9", label: "Silver" },
  { hex: "#131a23", label: "Graphite" },
  { hex: "#00d4ae", label: "Lagoon" },
  { hex: "#f53639", label: "Cherry" },
  { hex: "#ffab19", label: "Amber" },
  { hex: "#f9f8ea", label: "Pearl" },
] as const;

export type VehicleSpec = {
  body: (typeof MODELS)[number]["id"];
  paint: string;
};

export const DEFAULT_VEHICLE: VehicleSpec = {
  body: "coupe",
  paint: PAINTS[0].hex,
};

export function validVehicle(value: unknown): value is VehicleSpec {
  return (
    !!value &&
    typeof value === "object" &&
    "body" in value &&
    MODELS.some((model) => model.id === value.body) &&
    "paint" in value &&
    PAINTS.some((paint) => paint.hex === value.paint)
  );
}
