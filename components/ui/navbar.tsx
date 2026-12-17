"use client";

import { DASHBOARD_ALIGN_SEARCH_ICON } from "@/components/ui/HomeDashboard/dashboard-layout";
import { cn } from "@/lib/utils";

import Pill from "./pill";

export default function Navbar() {
  return (
    <nav className="pointer-events-none fixed inset-x-0 top-0 z-50 app-column-x pt-4">
      <div className="pointer-events-auto mx-auto w-full max-w-4xl">
        <Pill className={cn(DASHBOARD_ALIGN_SEARCH_ICON, "pr-6 sm:pr-10")} />
      </div>
    </nav>
  );
}
