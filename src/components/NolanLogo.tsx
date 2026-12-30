import React from "react";

interface NolanLogoProps {
  variant?: "header" | "hero" | "compact" | "square";
  showBadge?: boolean;
  className?: string;
}

const NOLAN_ICON_SRC = "/assets/aistudio/Screenshot_2026-12-30_000951_e857b23d.png";

export const NolanLogo: React.FC<NolanLogoProps> = ({
  variant = "header",
  className = "",
}) => {
  const isHero = variant === "hero";
  const isCompact = variant === "compact";
  const isSquare = variant === "square";

  if (isSquare) {
    return (
      <div
        className={`w-10 h-10 rounded-[10px] bg-[#1B2A6B] overflow-hidden flex items-center justify-center shrink-0 select-none ${className}`}
      >
        <img
          src={NOLAN_ICON_SRC}
          alt="NOLANCane"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={NOLAN_ICON_SRC}
        alt="NOLANCane"
        className={`object-contain shrink-0 ${
          isHero ? "w-12 h-12" : isCompact ? "w-6 h-6" : "w-8 h-8"
        }`}
      />
      <span
        className={`font-medium tracking-tight text-white ${
          isHero ? "text-2xl" : isCompact ? "text-base" : "text-lg"
        }`}
      >
        NOLANCane
      </span>
    </div>
  );
};
