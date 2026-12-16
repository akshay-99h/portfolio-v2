import { Cherry, Droplet, Flower2, Leaf, Moon, Star, Sun } from "lucide-react";
import type { PictureSymbol as Kind } from "./island-puzzles";

const symbols = {
  sun: { Icon: Sun, color: "#9a501b" },
  leaf: { Icon: Leaf, color: "#356b47" },
  flower: { Icon: Flower2, color: "#9c4667" },
  drop: { Icon: Droplet, color: "#226c94" },
  moon: { Icon: Moon, color: "#65517d" },
  berry: { Icon: Cherry, color: "#a04247" },
  star: { Icon: Star, color: "#946617" },
} as const;

export function PictureSymbol({ kind }: { kind: Kind }) {
  const { Icon, color } = symbols[kind];
  return <Icon className="size-6" color={color} aria-hidden />;
}
