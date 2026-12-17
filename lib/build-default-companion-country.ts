import { DEFAULT_COMPANION_COUNTRY_FALLBACK } from "@/lib/default-companion";

/** users.country → Clerk publicMetadata.country → Earth */
export function resolveDefaultCompanionCountry(input: {
  userCountry?: string | null;
  clerkPublicMetadata?: Record<string, unknown> | null;
}) {
  const fromUser = input.userCountry?.trim();
  if (fromUser) return fromUser;

  const fromClerk = input.clerkPublicMetadata?.country;
  if (typeof fromClerk === "string" && fromClerk.trim()) {
    return fromClerk.trim();
  }

  return DEFAULT_COMPANION_COUNTRY_FALLBACK;
}
