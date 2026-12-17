"use client";

import { SignUp } from "@clerk/nextjs";

import { stanectClerkAppearance } from "@/lib/clerk-appearance";

import AuthStage from "./auth/AuthStage";

export default function SignupComponent() {
  return (
    <AuthStage
      title="Start practicing"
      description="Create an account and start talking with Petra in seconds — judgment-free."
    >
      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/login"
        forceRedirectUrl="/welcome"
        fallbackRedirectUrl="/welcome"
        appearance={stanectClerkAppearance}
      />
    </AuthStage>
  );
}
