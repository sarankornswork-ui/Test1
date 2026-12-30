import React from "react";
import { motion } from "motion/react";

interface SuperAppSkeletonProps {
  fullscreen?: boolean;
  appLogoUrl?: string;
}

export const SuperAppSkeleton: React.FC<SuperAppSkeletonProps> = ({
  fullscreen = false,
}) => {
  if (!fullscreen) {
    return (
      <div className="space-y-4 py-2" aria-busy="true" aria-label="Loading">
        <div className="h-28 rounded-[20px] bg-white/90 dark:bg-[#18234a] animate-pulse" />
        <div className="h-44 rounded-[20px] bg-white/90 dark:bg-[#18234a] animate-pulse" />
        <div className="h-56 rounded-[20px] bg-white/90 dark:bg-[#18234a] animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      key="nolan-launch-screen"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.25, ease: "easeOut" },
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b2a6b] dark:bg-[#0c1229] select-none"
      aria-busy="true"
      aria-label="NOLANCane"
    >
      <motion.img
        src="/assets/aistudio/Screenshot_2026-12-30_000951_e857b23d.png"
        alt="NOLANCane"
        initial={{ opacity: 0.85, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-28 h-28 object-contain"
      />
    </motion.div>
  );
};
