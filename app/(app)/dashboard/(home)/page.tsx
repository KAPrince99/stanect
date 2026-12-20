import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { prepareFirstConversation } from "@/app/(app)/actions/prepare-first-conversation";
import DashboardCompanionList from "@/components/ui/HomeDashboard/DashboardCompanionList";

export default async function Dashboard() {
  const { userId } = await auth();
  if (!userId) redirect("/login");

  const result = await prepareFirstConversation();
  if (result.kind === "new") {
    redirect(`/dashboard/${result.companionId}?onboarding=1`);
  }

  return (
    <main className="dashboard-dock-pad">
      <DashboardCompanionList userId={userId} />
    </main>
  );
}
