import { Loader2 } from "lucide-react";

export default function WelcomeLoading() {
  return (
    <div
      className="app-column-x flex min-h-screen flex-col items-center justify-center pt-24 pb-28"
      role="status"
      aria-label="Getting your companion ready"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 px-6 py-10 text-center shadow-xl backdrop-blur-xl">
        <Loader2 className="mx-auto size-8 animate-spin text-amber-300" />
        <h1 className="type-display mt-6 text-2xl">Getting Petra ready</h1>
        <p className="type-body mx-auto mt-3 max-w-sm text-white/70">
          Setting up your profile and first conversation. This only takes a
          moment.
        </p>
      </div>
      <span className="sr-only">Getting your companion ready…</span>
    </div>
  );
}
