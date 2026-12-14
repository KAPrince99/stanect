import { MarketingCta } from "@/components/ui/MarketingCta";

export function HeroCTA() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-4 animate-fade-up animation-delay-800">
      <MarketingCta href="/dashboard">Begin</MarketingCta>
    </div>
  );
}
