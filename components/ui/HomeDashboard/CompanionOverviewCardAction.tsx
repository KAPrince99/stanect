import { memo } from "react";

import { CtaButton } from "@/components/ui/CtaButton";

interface CompanionOverviewCardActionProps {
  cardHref: string;
  enableNavigation: boolean;
}

function CompanionOverviewCardAction({
  cardHref,
  enableNavigation,
}: CompanionOverviewCardActionProps) {
  return (
    <CtaButton
      href={enableNavigation ? cardHref : undefined}
      size="md"
      className="w-full shadow-lg"
      disabled={!enableNavigation}
    >
      Start Convo
    </CtaButton>
  );
}

export default memo(CompanionOverviewCardAction);
