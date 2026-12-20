import { MarketingCta } from "@/components/ui/MarketingCta";

interface NavbarPrimaryActionProps {
  isSignedIn?: boolean;
}

export function NavbarPrimaryAction({ isSignedIn }: NavbarPrimaryActionProps) {
  const href = isSignedIn ? "/dashboard" : "/login";

  return (
    <MarketingCta
      href={href}
      prefetch={href === "/login" ? true : undefined}
      className="hidden md:flex"
    >
      {isSignedIn ? "Dashboard" : "Begin"}
    </MarketingCta>
  );
}
