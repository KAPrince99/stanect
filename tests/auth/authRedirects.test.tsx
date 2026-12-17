import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginComponent from "@/components/ui/LoginComponent";
import SignupComponent from "@/components/ui/SignupComponent";

const clerkCapture = vi.hoisted(() => ({
  signIn: null as Record<string, unknown> | null,
  signUp: null as Record<string, unknown> | null,
}));

vi.mock("@clerk/nextjs", () => ({
  SignIn: (props: Record<string, unknown>) => {
    clerkCapture.signIn = props;
    return <div data-testid="clerk-signin" />;
  },
  SignUp: (props: Record<string, unknown>) => {
    clerkCapture.signUp = props;
    return <div data-testid="clerk-signup" />;
  },
}));

vi.mock("@/components/ui/auth/AuthStage", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

describe("auth redirects to welcome", () => {
  beforeEach(() => {
    clerkCapture.signIn = null;
    clerkCapture.signUp = null;
  });

  it("SignIn fallbackRedirectUrl is /welcome", () => {
    render(<LoginComponent />);
    expect(clerkCapture.signIn).toMatchObject({
      fallbackRedirectUrl: "/welcome",
      path: "/login",
    });
  });

  it("SignUp fallbackRedirectUrl is /welcome", () => {
    render(<SignupComponent />);
    expect(clerkCapture.signUp).toMatchObject({
      fallbackRedirectUrl: "/welcome",
      path: "/sign-up",
    });
  });
});
