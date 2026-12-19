"use client";
import React, { memo } from "react";
import TabCard from "./TabCard";
import { motion } from "framer-motion";
import { motionVariants } from "@/lib/motion";

interface TabItem {
  name: string;
}

interface TabGridProps {
  tabs: TabItem[];
  completedTabs: boolean[];
  isActive: number;
  onTabClick: (index: number) => void;
}

function TabGrid({ tabs, completedTabs, isActive, onTabClick }: TabGridProps) {
  return (
    <motion.div
      data-tour="create-stepper"
      variants={motionVariants.fadeUp}
      initial="hidden"
      animate="visible"
      className="mx-auto mb-4 flex min-w-0 w-full max-w-[600px] items-center rounded-full border border-white/10 bg-white/8 p-1.5 backdrop-blur-md sm:mb-5 sm:p-2"
    >
      {tabs.map((tab, index) => {
        const isCompleted = Boolean(completedTabs[index]);
        const isLastTab = index === tabs.length - 1;

        return (
          <React.Fragment key={tab.name}>
            <TabCard
              name={tab.name}
              index={index}
              isActive={isActive === index}
              isCompleted={isCompleted}
              onTabClick={onTabClick}
            />

            {!isLastTab && (
              <div
                aria-hidden="true"
                className={`mx-1 h-px flex-1 rounded-full transition-colors ${isCompleted ? "bg-amber-400/50" : "bg-white/20"}`}
              />
            )}
          </React.Fragment>
        );
      })}
    </motion.div>
  );
}

export default memo(TabGrid);
