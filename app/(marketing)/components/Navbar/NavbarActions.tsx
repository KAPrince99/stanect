import { SignedIn } from "@clerk/nextjs";

import { NavbarPrimaryAction } from "./NavbarPrimaryAction";
import { NavbarUserMenu } from "./NavbarUserMenu";
import { memo } from "react";

interface NavbarActionsProps {
  isLoading: boolean;
  isSignedIn?: boolean;
  onPrimaryAction: () => void;
}

function NavbarActions({
  isLoading,
  isSignedIn,
  onPrimaryAction,
}: NavbarActionsProps) {
  return (
    <div className="flex items-center gap-4">
      <NavbarPrimaryAction
        isLoading={isLoading}
        isSignedIn={isSignedIn}
        onClick={onPrimaryAction}
      />

      <SignedIn>
        <NavbarUserMenu />
      </SignedIn>
    </div>
  );
}
export default memo(NavbarActions);
