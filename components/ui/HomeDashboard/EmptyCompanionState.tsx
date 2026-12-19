"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

import { lordColors } from "@/lib/brand";
import { motionTransition, motionVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { Button } from "../button";
import LordIcon from "../lordIcon";
import { CREATE_LORD_ICON } from "../sidebar/sidebarNavConfig";

interface EmptyCompanionStateProps {
  onStartSetup: () => void;
  isPending?: boolean;
}

const CREATE_PILL =
  "box-border h-16 min-h-16 gap-3 border px-10 py-0 !text-xl font-semibold !leading-none";

function EmptyCompanionState({
  onStartSetup,
  isPending = false,
}: EmptyCompanionStateProps) {
  return (
    <motion.div
      variants={motionVariants.fadeUp}
      initial="hidden"
      animate="visible"
      transition={motionTransition.soft}
      className="flex min-h-[min(70vh,36rem)] w-full flex-col items-center justify-center"
    >
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className={cn(CREATE_PILL, "shrink-0 justify-center border-0")}
        onClick={onStartSetup}
        disabled={isPending}
        data-tour="dashboard-empty-create"
        aria-label="Create companion"
      >
        {isPending ? (
          <Loader2 className="size-8 animate-spin" />
        ) : (
          <LordIcon
            src={CREATE_LORD_ICON}
            trigger="hover"
            colors={lordColors({
              primary: "accent",
              secondary: "white",
              tertiary: "accent",
            })}
            width={34}
            height={34}
          />
        )}
        Create companion
      </Button>
    </motion.div>
  );
}

export default memo(EmptyCompanionState);
