import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { shouldRunFirstOnboardingBootstrap } from "@/app/(app)/actions/bootstrap";
import DashboardCompanionList from "@/components/ui/HomeDashboard/DashboardCompanionList";

export default async function Dashboard() {
  const { userId } = await auth();
  if (!userId) redirect("/login");

  // First-time only: send to /welcome. Never bounce an existing session
  // back into the caller UI from here.
  if (await shouldRunFirstOnboardingBootstrap()) {
    redirect("/welcome");
  }

  return (
    <main className="dashboard-dock-pad">
      <DashboardCompanionList userId={userId} />
    </main>
  );
}
