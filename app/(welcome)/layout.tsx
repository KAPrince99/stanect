import type { ReactNode } from "react";

/** Bare shell for first-run conversation setup — no navbar, sidebar, or dock. */
export default function WelcomeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen text-white antialiased">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-br from-backdrop-from via-backdrop-via to-backdrop-to" />
        <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent" />
      </div>
      {children}
    </div>
  );
}
