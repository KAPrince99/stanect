import { ArrowRight } from "lucide-react";

/** Pair with a parent that has the `group` class. */
export function HoverArrow() {
  return (
    <span
      aria-hidden
      className="inline-flex w-0 items-center overflow-hidden transition-[width,margin] duration-300 ease-out group-hover:ml-1.5 group-hover:w-4"
    >
      <ArrowRight className="size-4 shrink-0 translate-x-full opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100" />
    </span>
  );
}
