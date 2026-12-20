"use client";

import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";
import { motion } from "framer-motion";

import { motionTransition } from "@/lib/motion";

interface AuthStageProps {
  children: ReactNode;
  showBrand?: boolean;
}

export default function AuthStage({
  children,
  showBrand = true,
}: AuthStageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={motionTransition.soft}
      className="flex w-full max-w-[480px] flex-col items-center"
    >
      {showBrand ? (
        <Link
          href="/"
          aria-label="Stanect"
          className="mb-8 transition hover:opacity-85"
        >
          <Image
            src="/logo/logo.svg"
            alt="Stanect"
            width={48}
            height={48}
            className="size-12 object-contain"
          />
        </Link>
      ) : null}

      {children}
    </motion.div>
  );
}
