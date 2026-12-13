import { Loader2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { HoverArrow } from "@/components/ui/HoverArrow";

interface NavbarPrimaryActionProps {
  isLoading: boolean;
  isSignedIn?: boolean;
  onClick: () => void;
}

export function NavbarPrimaryAction({
  isLoading,
  isSignedIn,
  onClick,
}: NavbarPrimaryActionProps) {
  return (
    <Button
      asChild
      onClick={onClick}
      disabled={isLoading}
      variant="primary"
      size="lg"
      className="group hidden h-10 px-10 text-base tracking-wide shadow-lg hover:from-brand-from hover:to-brand-to md:flex"
    >
      <Link href={isSignedIn ? "/dashboard" : "/login"}>
        {isLoading ? <Loader2 className="animate-spin" /> : null}
        {isSignedIn ? "Dashboard" : "Begin"}
        <HoverArrow />
      </Link>
    </Button>
  );
}
