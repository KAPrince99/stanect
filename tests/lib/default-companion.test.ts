import { describe, expect, it } from "vitest";

import { resolveDefaultCompanionCountry } from "@/lib/build-default-companion-country";
import { DEFAULT_COMPANION } from "@/lib/default-companion";
import { buildFirstMessage } from "@/lib/buildPompt";

describe("default companion", () => {
  it("uses Petra café defaults", () => {
    expect(DEFAULT_COMPANION.companion_name).toBe("Petra");
    expect(DEFAULT_COMPANION.voice).toBe("female");
    expect(DEFAULT_COMPANION.scene).toContain("café");
  });

  it("resolves country from user, then Clerk, then Earth", () => {
    expect(
      resolveDefaultCompanionCountry({
        userCountry: "Ghana",
        clerkPublicMetadata: { country: "Nigeria" },
      }),
    ).toBe("Ghana");

    expect(
      resolveDefaultCompanionCountry({
        userCountry: null,
        clerkPublicMetadata: { country: "Kenya" },
      }),
    ).toBe("Kenya");

    expect(
      resolveDefaultCompanionCountry({
        userCountry: "  ",
        clerkPublicMetadata: {},
      }),
    ).toBe("Earth");
  });

  it("builds a scene-aware spoken first message", () => {
    expect(
      buildFirstMessage({
        companion_name: "Petra",
        scene: "a quiet café corner",
        voice: "female",
        duration: "2",
        country: "Earth",
      }),
    ).toContain("Petra");
  });
});
