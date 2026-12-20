import { SignedIn } from "@clerk/nextjs";

import { NavbarPrimaryAction } from "./NavbarPrimaryAction";
import { NavbarUserMenu } from "./NavbarUserMenu";
import { memo } from "react";

interface NavbarActionsProps {
  isSignedIn?: boolean;
}

function NavbarActions({ isSignedIn }: NavbarActionsProps) {
  return (
    <div className="flex items-center gap-4">
      <NavbarPrimaryAction isSignedIn={isSignedIn} />

      <SignedIn>
        <NavbarUserMenu />
      </SignedIn>
    </div>
  );
}
export default memo(NavbarActions);
