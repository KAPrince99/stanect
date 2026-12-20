# Bucket list

Items to come back to later.

## First-time Google login skips onboarding

**Problem:** A new user can tap **Continue with Google** on `/login`. Clerk creates the account, then login always redirects to `/dashboard`.

**What they miss:** `/welcome` is what creates Petra and sends a first-time user to `/dashboard/[id]?onboarding=1`. Dashboard only shows **Create companion** when the account has no companions.

**Suggestion:** On the login form, send transferable sign-ups to `/welcome` with Clerk `signUpForceRedirectUrl` / `signUpFallbackRedirectUrl`. Returning Google users should still go to `/dashboard`.
