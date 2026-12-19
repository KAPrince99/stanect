"use client";

import React, { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { motionVariants } from "@/lib/motion";

import TabGrid from "./TabGrid";
import TabNavigation from "./TabNavigation";

interface TabItem {
  name: string;
}

interface TabFormPresenterProps {
  tabs: TabItem[];
  completedTabs: boolean[];
  isActive: number;
  activeTabKey: number;
  transitionDirection: 1 | -1;
  onTabClick: (index: number) => void;
  activeTabContent: React.ReactNode;
  showNavigation: boolean;
  onPrevClick: () => void;
  onNextClick: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
}

function TabFormPresenter({
  tabs,
  completedTabs,
  isActive,
  activeTabKey,
  transitionDirection,
  onTabClick,
  activeTabContent,
  showNavigation,
  onPrevClick,
  onNextClick,
  canGoPrev,
  canGoNext,
}: TabFormPresenterProps) {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <TabGrid
        tabs={tabs}
        completedTabs={completedTabs}
        isActive={isActive}
        onTabClick={onTabClick}
      />

      <div data-tour="create-panel" className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={activeTabKey}
            custom={transitionDirection}
            className="w-full"
            variants={motionVariants.tabContentSlide}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {activeTabContent}
          </motion.div>
        </AnimatePresence>
      </div>

      {showNavigation && (
        <TabNavigation
          onPrevClick={onPrevClick}
          onNextClick={onNextClick}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
        />
      )}
    </div>
  );
}

export default memo(TabFormPresenter);
