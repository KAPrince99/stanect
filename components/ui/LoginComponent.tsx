"use client";

import { SignIn } from "@clerk/nextjs";

import { stanectClerkAppearance } from "@/lib/clerk-appearance";

import AuthStage from "./auth/AuthStage";

export default function LoginComponent() {
  return (
    <AuthStage>
      <SignIn
        routing="path"
        path="/login"
        signUpUrl="/sign-up"
        forceRedirectUrl="/dashboard"
        fallbackRedirectUrl="/dashboard"
        signUpForceRedirectUrl="/welcome"
        signUpFallbackRedirectUrl="/welcome"
        appearance={stanectClerkAppearance}
      />
    </AuthStage>
  );
}
