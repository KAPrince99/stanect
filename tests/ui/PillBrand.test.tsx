import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import PillBrand from "@/components/ui/pill/PillBrand";
import { testMocks } from "@/tests/support/mocks";

vi.mock("@clerk/nextjs", () => ({
  SignedIn: ({ children }: { children?: ReactNode }) =>
    testMocks.clerk.isSignedIn ? <>{children}</> : null,
  SignedOut: ({ children }: { children?: ReactNode }) =>
    testMocks.clerk.isSignedIn ? null : <>{children}</>,
}));

describe("PillBrand", () => {
  it("links signed-out users to home", () => {
    testMocks.clerk.isSignedIn = false;
    render(<PillBrand />);

    expect(screen.getByRole("link", { name: "Stanect" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("links signed-in users to the dashboard", () => {
    testMocks.clerk.isSignedIn = true;
    render(<PillBrand />);

    expect(screen.getByRole("link", { name: "Stanect" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });
});
