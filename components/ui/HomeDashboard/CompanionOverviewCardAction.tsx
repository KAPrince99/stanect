import { memo } from "react";

import { CtaButton } from "@/components/ui/CtaButton";

interface CompanionOverviewCardActionProps {
  cardHref: string;
  enableNavigation: boolean;
  tourStartConvo?: boolean;
}

function CompanionOverviewCardAction({
  cardHref,
  enableNavigation,
  tourStartConvo = false,
}: CompanionOverviewCardActionProps) {
  return (
    <div
      data-tour={tourStartConvo ? "dashboard-start-convo" : undefined}
      className="w-full"
    >
      <CtaButton
        href={enableNavigation ? cardHref : undefined}
        size="md"
        className="w-full shadow-lg"
        disabled={!enableNavigation}
      >
        Start Convo
      </CtaButton>
    </div>
  );
}

export default memo(CompanionOverviewCardAction);
