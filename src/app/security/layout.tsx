import type { Viewport } from "next";
import type { ReactNode } from "react";
import { PortfolioShell } from "@/components/portfolio/portfolio-shell";

export const viewport: Viewport = { themeColor: "#080b10" };

export default function SecurityLayout({ children }: { children: ReactNode }) {
  return <PortfolioShell mode="security">{children}</PortfolioShell>;
}
