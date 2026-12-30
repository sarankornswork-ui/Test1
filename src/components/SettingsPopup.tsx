import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Settings } from "lucide-react";
import { PadlockIcon } from "./SuperAppHeader";
import type { SpokenLanguage } from "../types/assistant";

interface SettingsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  language: SpokenLanguage;
  deviceOnline: boolean;
  hasCareToken: boolean;
  onToggleProfileLock: () => void;
  onOpenAllSettings: () => void;
}

export const SettingsPopup: React.FC<SettingsPopupProps> = ({
  isOpen,
  onClose,
  language,
  deviceOnline,
  hasCareToken,
  onToggleProfileLock,
  onOpenAllSettings,
}) => {
  const isEn = language === "en";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40"
            aria-hidden="true"
          />

          <motion.div
            key="settings-popover"
            role="dialog"
            aria-label={isEn ? "Settings" : "การตั้งค่า"}
            initial={{ opacity: 0, scale: 0.94, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-4 right-4 z-50 w-[186px] bg-white dark:bg-[#18234A] rounded-[24px] p-4 shadow-[0_12px_36px_rgba(11,18,52,0.35)] flex flex-col gap-5 origin-top-right"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="leading-tight min-w-0">
                <p className="text-[12px] font-medium text-[#1B2A6B] dark:text-white">
                  NOLANCane
                </p>
                <p
                  className={`text-[15px] font-medium mt-0.5 ${
                    deviceOnline
                      ? "text-[#0066FF] dark:text-[#3B8BFF]"
                      : "text-[#6B7280] dark:text-slate-400"
                  }`}
                >
                  {deviceOnline
                    ? isEn
                      ? "Online"
                      : "ออนไลน์"
                    : isEn
                      ? "Offline"
                      : "ออฟไลน์"}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? "Close" : "ปิด"}
                className="text-[#0066FF] dark:text-[#3B8BFF] hover:opacity-80 active:scale-95 transition cursor-pointer shrink-0 -mt-0.5 -mr-0.5"
              >
                <Settings className="w-[26px] h-[26px]" strokeWidth={1.9} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onToggleProfileLock();
              }}
              className="flex items-center gap-2 text-left text-[13px] font-medium text-[#1B2A6B] dark:text-white hover:opacity-75 transition cursor-pointer"
            >
              <PadlockIcon
                unlocked={hasCareToken}
                className="w-4 h-4 text-[#0066FF] dark:text-[#3B8BFF] shrink-0"
              />
              <span>{isEn ? "Profile" : "โปรไฟล์"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAllSettings();
              }}
              className="text-left text-[13px] font-medium text-[#1B2A6B] dark:text-white hover:opacity-75 transition cursor-pointer"
            >
              {isEn ? "All Settings" : "การตั้งค่าทั้งหมด"}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
