import { Loader2 } from "lucide-react";

export default function WelcomeLoading() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center"
      role="status"
      aria-label="Getting your companion ready"
    >
      <Loader2 className="size-8 animate-spin text-white/70" />
      <span className="sr-only">Getting your companion ready…</span>
    </div>
  );
}
