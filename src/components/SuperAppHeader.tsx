import React from "react";
import { BellRing, Settings } from "lucide-react";
import type { SpokenLanguage } from "../types/assistant";

export const PadlockIcon: React.FC<{ unlocked?: boolean; className?: string }> = ({
  unlocked = false,
  className = "w-6 h-6",
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {unlocked ? (
      <path
        d="M8.2 10.5V7.5C8.2 5.4 9.9 3.7 12 3.7C13.7 3.7 15.1 4.8 15.6 6.3"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    ) : (
      <path
        d="M8.2 10.5V7.7C8.2 5.6 9.9 3.9 12 3.9C14.1 3.9 15.8 5.6 15.8 7.7V10.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    )}
    <rect x="5" y="10.2" width="14" height="10.3" rx="2.6" fill="currentColor" />
  </svg>
);

interface SuperAppHeaderProps {
  greetingName: string;
  language: SpokenLanguage;
  unreadAlertsCount: number;
  onOpenInbox: () => void;
  onOpenSettingsPopup: () => void;
  hasCareToken: boolean;
  onToggleVaultLock: () => void;
  onLogoClick?: () => void;
}

export const SuperAppHeader: React.FC<SuperAppHeaderProps> = ({
  greetingName,
  language,
  unreadAlertsCount,
  onOpenInbox,
  onOpenSettingsPopup,
  hasCareToken,
  onToggleVaultLock,
  onLogoClick,
}) => {
  const isEn = language === "en";

  return (
    <header className="sticky top-0 z-30 bg-[#1B2A6B] dark:bg-[#0C1229] pt-safe">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
        {/* Left: Crisp Electric Blue Padlock + Greeting */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleVaultLock}
            aria-label={
              hasCareToken
                ? isEn
                  ? "Lock caregiver mode"
                  : "ล็อกโหมดผู้ดูแล"
                : isEn
                  ? "Unlock caregiver mode"
                  : "เข้าสู่โหมดผู้ดูแล"
            }
            className="w-8 h-8 flex items-center justify-center text-[#0066FF] hover:opacity-80 active:scale-95 transition shrink-0 cursor-pointer"
          >
            <PadlockIcon unlocked={hasCareToken} className="w-[22px] h-[22px]" />
          </button>

          <button
            type="button"
            onClick={onLogoClick}
            className="flex flex-col items-start text-left leading-tight min-w-0 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <span className="text-[12px] font-normal text-white/90 leading-none">
              {isEn ? "Hello" : "สวัสดี"}
            </span>
            <span className="text-[22px] font-medium text-white tracking-tight truncate max-w-[180px] leading-snug">
              {greetingName}
            </span>
          </button>
        </div>

        {/* Right: White Bell + White Settings Gear */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenInbox}
            aria-label={isEn ? "Notifications" : "การแจ้งเตือน"}
            className="relative w-10 h-10 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          >
            <BellRing className="w-[26px] h-[26px]" strokeWidth={1.7} />
            {unreadAlertsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0066FF] ring-2 ring-[#1B2A6B] dark:ring-[#0C1229]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettingsPopup}
            aria-label={isEn ? "Settings" : "การตั้งค่า"}
            className="w-10 h-10 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          >
            <Settings className="w-[26px] h-[26px]" strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </header>
  );
};
