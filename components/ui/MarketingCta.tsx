import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { CtaButton } from "@/components/ui/CtaButton";
import { cn } from "@/lib/utils";

const marketingCtaClassName =
  "h-10 px-10 text-base tracking-wide shadow-lg";

type MarketingCtaProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  leading?: ReactNode;
  target?: string;
  rel?: string;
};

/** Begin-sized marketing CTA. Primary uses shared pattern; secondary keeps size only. */
export function MarketingCta({
  href,
  children,
  variant = "primary",
  className,
  onClick,
  disabled,
  leading,
  target,
  rel,
}: MarketingCtaProps) {
  if (variant === "secondary") {
    return (
      <Button
        asChild
        onClick={onClick}
        disabled={disabled}
        variant="secondary"
        size="lg"
        className={cn(marketingCtaClassName, className)}
      >
        <Link href={href} target={target} rel={rel}>
          {leading}
          {children}
        </Link>
      </Button>
    );
  }

  return (
    <CtaButton
      href={href}
      size="lg"
      onClick={onClick}
      disabled={disabled}
      leading={leading}
      target={target}
      rel={rel}
      className={cn(marketingCtaClassName, className)}
    >
      {children}
    </CtaButton>
  );
}

export { marketingCtaClassName };
