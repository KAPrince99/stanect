import { SignInButton } from "@clerk/nextjs";
import { LogIn } from "lucide-react";

import { CtaButton } from "@/components/ui/CtaButton";

export default function PillSignInButton() {
  return (
    <SignInButton mode="modal" forceRedirectUrl="/dashboard">
      <CtaButton
        size="md"
        className="px-5 shadow-xl hover:scale-105 hover:shadow-amber-500/50"
        leading={<LogIn className="h-5 w-5" />}
      >
        <span className="hidden sm:inline">Sign In</span>
      </CtaButton>
    </SignInButton>
  );
}
