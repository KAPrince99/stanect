import { Pulse } from "../Pulse";

interface AuthRouteLoadingProps {
  mode?: "login" | "signup";
}

function ClerkFormGhost() {
  return (
    <div className="flex w-full flex-col">
      <Pulse className="h-7 w-40 rounded-md" />
      <Pulse className="mt-2 h-4 w-52" />

      <Pulse className="mt-6 h-11 w-full rounded-xl bg-white/20" />

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/15" />
        <Pulse className="h-3 w-6" />
        <div className="h-px flex-1 bg-white/15" />
      </div>

      <Pulse className="h-3 w-16" />
      <Pulse className="mt-2 h-10 w-full rounded-xl border border-white/15" />
      <Pulse className="mt-4 h-3 w-20" />
      <Pulse className="mt-2 h-10 w-full rounded-xl border border-white/15" />

      <Pulse className="mt-6 h-10 w-full rounded-xl bg-amber-400/25" />

      <div className="mt-6 flex items-center justify-center gap-2">
        <Pulse className="h-3 w-32" />
        <Pulse className="h-3 w-14" />
      </div>
    </div>
  );
}

export function AuthRouteLoading({ mode = "login" }: AuthRouteLoadingProps) {
  const label = mode === "signup" ? "Loading sign up" : "Loading sign in";

  return (
    <div
      className="flex w-full max-w-[480px] flex-col items-center"
      role="status"
      aria-label={label}
    >
      {mode !== "signup" ? (
        <Pulse className="mb-8 size-12 rounded-xl" />
      ) : null}

      <div className="w-full rounded-3xl border border-white/10 bg-white/5 px-6 py-8 shadow-2xl shadow-black/40 backdrop-blur-xl sm:px-8">
        <ClerkFormGhost />
      </div>

      <span className="sr-only">{label}…</span>
    </div>
  );
}
