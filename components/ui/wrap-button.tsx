/* eslint-disable no-restricted-syntax -- bespoke hero CTA with its own gradient, intentionally outside the Button system */
import React from "react";
import Link from "next/link";
import { Globe } from "lucide-react";

import { HoverArrow } from "@/components/ui/HoverArrow";
import { cn } from "@/lib/utils";

interface WrapButtonProps {
  className?: string;
  children: React.ReactNode;
  href?: string;
}

const WrapButton: React.FC<WrapButtonProps> = ({
  className,
  children,
  href,
}) => {
  return (
    <div className="flex items-center justify-center">
      <Link href={href ? href : "#"}>
        <div
          className={cn(
            "group flex h-16 cursor-pointer items-center gap-2 rounded-full border border-[#3B3A3A] bg-[#151515] p-[11px]",
            className,
          )}
        >
          <div className="flex h-[43px] items-center justify-center rounded-full border border-[#3B3A3A] bg-amber-500 font-mono text-black dark:bg-amber-200">
            <Globe className="mx-2 animate-spin" />
            <p className="mr-3 font-medium tracking-tight">
              {children ? children : "Get Started"}
            </p>
            <span className="mr-3">
              <HoverArrow />
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default WrapButton;
