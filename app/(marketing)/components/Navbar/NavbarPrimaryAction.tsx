import { Loader2 } from "lucide-react";

import { MarketingCta } from "@/components/ui/MarketingCta";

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
    <MarketingCta
      href={isSignedIn ? "/dashboard" : "/login"}
      onClick={onClick}
      disabled={isLoading}
      leading={isLoading ? <Loader2 className="animate-spin" /> : null}
      className="hidden md:flex"
    >
      {isSignedIn ? "Dashboard" : "Begin"}
    </MarketingCta>
  );
}
