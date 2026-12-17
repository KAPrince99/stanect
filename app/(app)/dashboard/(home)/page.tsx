import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import {
  bootstrapFirstOnboarding,
  shouldRunFirstOnboardingBootstrap,
} from "@/app/(app)/actions/bootstrap";
import DashboardCompanionList from "@/components/ui/HomeDashboard/DashboardCompanionList";

export default async function Dashboard() {
  const { userId } = await auth();
  if (!userId) redirect("/login");

  // Sign-up should go to /welcome, but Clerk env/dashboard redirects often land
  // here first — run bootstrap so first-time users still get Petra + tour.
  if (await shouldRunFirstOnboardingBootstrap()) {
    const result = await bootstrapFirstOnboarding();
    if (result.kind === "new") {
      redirect(`/dashboard/${result.companionId}?onboarding=1`);
    }
  }

  return (
    <main className="dashboard-dock-pad">
      <DashboardCompanionList userId={userId} />
    </main>
  );
}
