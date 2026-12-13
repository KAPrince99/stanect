export type NavLinkItem = {
  name: string;
  href: string;
  id: string;
};

export const NAV_LINKS: NavLinkItem[] = [
  { name: "Scenarios", href: "/#scenarios", id: "scenarios" },
  { name: "Pricing", href: "/#pricing", id: "pricing" },
  { name: "About", href: "/company", id: "about" },
  { name: "Features", href: "/features", id: "features" },
];

export const isSectionLink = (link: NavLinkItem) => link.href.includes("#");
