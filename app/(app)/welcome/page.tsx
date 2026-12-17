import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { bootstrapFirstOnboarding } from "@/app/(app)/actions/bootstrap";

export default async function WelcomePage() {
  const { userId } = await auth();
  if (!userId) redirect("/login");

  const result = await bootstrapFirstOnboarding();

  if (result.kind === "new") {
    redirect(`/dashboard/${result.companionId}?onboarding=1`);
  }

  redirect("/dashboard");
}
