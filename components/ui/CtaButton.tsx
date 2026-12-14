import Link from "next/link";
import type { MouseEventHandler, ReactNode, TouchEventHandler } from "react";

import { Button } from "@/components/ui/button";
import { HoverArrow } from "@/components/ui/HoverArrow";
import { cn } from "@/lib/utils";

const ctaPatternClassName =
  "group hover:from-brand-from hover:to-brand-to";

type CtaButtonProps = {
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "default";
  className?: string;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement> | (() => void);
  disabled?: boolean;
  leading?: ReactNode;
  type?: "button" | "submit";
  target?: string;
  rel?: string;
  prefetch?: boolean;
  onMouseEnter?: MouseEventHandler<HTMLAnchorElement>;
  onFocus?: React.FocusEventHandler<HTMLAnchorElement>;
  onTouchStart?: TouchEventHandler<HTMLAnchorElement>;
  "aria-label"?: string;
};

/** Primary CTA pattern: locked hover + slide-in arrow. Size stays caller-controlled. */
export function CtaButton({
  children,
  size = "md",
  className,
  href,
  onClick,
  disabled,
  leading,
  type = "button",
  target,
  rel,
  prefetch,
  onMouseEnter,
  onFocus,
  onTouchStart,
  "aria-label": ariaLabel,
}: CtaButtonProps) {
  const classes = cn(ctaPatternClassName, className);

  if (href) {
    return (
      <Button
        asChild
        onClick={onClick}
        disabled={disabled}
        variant="primary"
        size={size}
        className={classes}
      >
        <Link
          href={href}
          target={target}
          rel={rel}
          prefetch={prefetch}
          aria-label={ariaLabel}
          onMouseEnter={onMouseEnter}
          onFocus={onFocus}
          onTouchStart={onTouchStart}
        >
          {leading}
          {children}
          <HoverArrow />
        </Link>
      </Button>
    );
  }

  return (
    <Button
      type={type}
      onClick={onClick}
      disabled={disabled}
      variant="primary"
      size={size}
      className={classes}
      aria-label={ariaLabel}
    >
      {leading}
      {children}
      <HoverArrow />
    </Button>
  );
}

export { ctaPatternClassName };
