import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { prepareFirstConversation } from "@/app/(app)/actions/prepare-first-conversation";

export default async function WelcomePage() {
  const { userId } = await auth();
  if (!userId) redirect("/login");

  const result = await prepareFirstConversation();

  if (result.kind === "new") {
    redirect(`/dashboard/${result.companionId}?onboarding=1`);
  }

  redirect("/dashboard");
}
