"use client";

import { CtaButton } from "@/components/ui/CtaButton";

export default function UpdatePlan({
  label = "Upgrade Plan",
}: {
  label?: string;
}) {
  return (
    <CtaButton
      href="/pricing"
      size="md"
      className="w-full shadow-2xl shadow-amber-500/40 sm:w-auto"
    >
      {label}
    </CtaButton>
  );
}
