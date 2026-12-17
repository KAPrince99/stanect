import { cn } from "@/lib/utils";

export function isSidebarRouteActive(pathname: string, href: string) {
  // Companion call lives under /dashboard/[id] — don't treat that as Dashboard.
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function sidebarTabClass(isActive: boolean) {
  return cn(
    "group relative block rounded-full p-4 transition-transform duration-200 hover:scale-105",
    isActive ? "" : "bg-white/5 hover:bg-white/20",
  );
}
