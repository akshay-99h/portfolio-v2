"use client";

import { Binary, Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import type { VisualThemeMode } from "./game";

type ThemeModeToggleProps = {
  mode: VisualThemeMode;
  onToggle: () => void;
  className?: string;
};

export function ThemeModeToggle({
  mode,
  onToggle,
  className,
}: ThemeModeToggleProps) {
  const isCyberpunk = mode === "cyberpunk";

  return (
    <Button
      type="button"
      onClick={onToggle}
      className={cn(
        "cyber-button h-8 rounded-none border-2 px-2.5 text-xs font-black uppercase tracking-[0.12em]",
        isCyberpunk ? "bg-[#ff4de1] text-black" : "bg-white text-black",
        className,
      )}
    >
      {isCyberpunk ? (
        <Palette className="mr-1 size-3.5" />
      ) : (
        <Binary className="mr-1 size-3.5" />
      )}
      {isCyberpunk ? "Neo Brutal" : "8-Bit Cyber"}
    </Button>
  );
}
