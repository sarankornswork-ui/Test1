import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  RefreshCw,
  Sparkles,
  UserRound,
} from "lucide-react";
import { CaregiverVaultPanel } from "./CaregiverVaultPanel";
import { CaregiverDailyPage } from "./CaregiverDailyPage";
import { CaregiverElderPage } from "./CaregiverElderPage";
import { CaregiverDevicePage } from "./CaregiverDevicePage";
import type {
  CareVaultSnapshot,
  SpeakerOutputTarget,
  SpokenLanguage,
} from "../types/assistant";

export type CareCarouselPageId = "daily" | "elder" | "device";

interface CaregiverCarouselViewProps {
  language: SpokenLanguage;
  careToken: string | null;
  passcodeConfigured: boolean;
  passcodeSource: "env" | "claimed" | "unclaimed";
  vault: CareVaultSnapshot | null;
  loadingVault: boolean;
  deviceOnline: boolean;
  hasHardwareMic?: boolean;
  speakerTarget?: SpeakerOutputTarget;
  onChangeSpeakerTarget?: (target: SpeakerOutputTarget) => void;
  onUnlockSuccess: (token: string) => void;
  onAuthFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onRefreshVault: () => Promise<void>;
  onRefreshSummary: () => Promise<void>;
  onSwitchProfile?: (profileId: string) => Promise<void> | void;
  onBackHome: () => void;
  initialPage?: CareCarouselPageId;
}

const PAGES: Array<{
  id: CareCarouselPageId;
  titleTh: string;
  titleEn: string;
}> = [
  { id: "daily", titleTh: "สรุปประจำวัน", titleEn: "Daily Summary" },
  { id: "elder", titleTh: "ข้อมูลผู้สูงอายุ", titleEn: "Elder Profile" },
  { id: "device", titleTh: "NOLANCane", titleEn: "NOLANCane" },
];

export const CaregiverCarouselView: React.FC<CaregiverCarouselViewProps> = ({
  language,
  careToken,
  passcodeConfigured,
  passcodeSource,
  vault,
  loadingVault,
  deviceOnline,
  hasHardwareMic = false,
  speakerTarget = deviceOnline ? "esp32_only" : "browser_only",
  onChangeSpeakerTarget,
  onUnlockSuccess,
  onAuthFetch,
  onRefreshVault,
  onRefreshSummary,
  onSwitchProfile,
  onBackHome,
  initialPage = "daily",
}) => {
  const isEn = language === "en";
  const initialIndex = Math.max(
    0,
    PAGES.findIndex((p) => p.id === initialPage)
  );
  const [pageIndex, setPageIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const currentPage = PAGES[pageIndex];

  const handleStep = (delta: number) => {
    setDirection(delta);
    setPageIndex((prev) => (prev + delta + PAGES.length) % PAGES.length);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([onRefreshVault(), onRefreshSummary()]);
    } finally {
      setRefreshing(false);
    }
  };

  const sharedPanelProps = {
    language,
    careToken,
    passcodeConfigured,
    passcodeSource,
    vault,
    loadingVault,
    onUnlockSuccess,
    onAuthFetch,
    onRefreshVault,
    onRefreshSummary,
    onSwitchProfile,
    hideChrome: true,
  };

  return (
    <div className="flex-1 flex flex-col bg-[#1B2A6B] dark:bg-[#0C1229]">
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-24 flex flex-col gap-5">
        {/* Clean < Title > Pill Switcher + Quiet Refresh */}
        <div className="flex items-center justify-center gap-2.5">
          <div className="bg-white dark:bg-[#18234A] rounded-full h-12 px-2.5 sm:px-3.5 flex items-center justify-between flex-1 max-w-md shadow-[0_2px_12px_rgba(11,18,52,0.12)]">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label={isEn ? "Previous" : "ก่อนหน้า"}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#1B2A6B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-white/10 active:scale-95 transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={1.9} />
            </button>

            <div className="inline-flex items-center gap-2 min-w-0 px-2">
              {currentPage.id === "daily" ? (
                <Sparkles className="w-4 h-4 text-[#0066FF] dark:text-[#60A5FA] shrink-0" strokeWidth={1.8} />
              ) : currentPage.id === "elder" ? (
                <UserRound className="w-4 h-4 text-[#0066FF] dark:text-[#60A5FA] shrink-0" strokeWidth={1.8} />
              ) : (
                <Cpu className="w-4 h-4 text-[#0066FF] dark:text-[#60A5FA] shrink-0" strokeWidth={1.8} />
              )}
              <span className="text-[17px] font-medium text-[#0066FF] dark:text-[#60A5FA] tracking-tight truncate">
                {isEn ? currentPage.titleEn : currentPage.titleTh}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label={isEn ? "Next" : "ถัดไป"}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#1B2A6B] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-white/10 active:scale-95 transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={1.9} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            aria-label={isEn ? "Refresh" : "รีเฟรช"}
            className="w-11 h-11 rounded-full bg-white/12 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition shrink-0"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.8}
            />
          </button>
        </div>

        {/* Loading / Empty Vault Guard */}
        {!vault ? (
          <div className="bg-white dark:bg-[#18234A] rounded-[22px] p-10 text-center text-[14px] font-normal text-[#6B7280] dark:text-white/65 shadow-[0_2px_14px_rgba(11,18,52,0.08)]">
            {loadingVault
              ? isEn
                ? "Loading caregiver view..."
                : "กำลังโหลดข้อมูล..."
              : isEn
                ? "Sign in with caregiver passcode to view details."
                : "กรุณาใส่รหัสผ่านผู้ดูแลเพื่อดูข้อมูล"}
          </div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentPage.id}
              custom={direction}
              initial={{ opacity: 0, x: direction >= 0 ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction >= 0 ? -16 : 16 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0"
            >
              {currentPage.id === "daily" && (
                <CaregiverDailyPage
                  language={language}
                  vault={vault}
                  onAuthFetch={onAuthFetch}
                  onRefreshVault={onRefreshVault}
                  onRefreshSummary={onRefreshSummary}
                  advancedLogsContent={
                    <CaregiverVaultPanel activeTab="logs" {...sharedPanelProps} />
                  }
                />
              )}

              {currentPage.id === "elder" && (
                <CaregiverElderPage
                  language={language}
                  vault={vault}
                  onAuthFetch={onAuthFetch}
                  onRefreshVault={onRefreshVault}
                  onRefreshSummary={onRefreshSummary}
                  onSwitchProfile={onSwitchProfile}
                />
              )}

              {currentPage.id === "device" && (
                <CaregiverDevicePage
                  language={language}
                  vault={vault}
                  deviceOnline={deviceOnline}
                  hasHardwareMic={hasHardwareMic}
                  speakerTarget={speakerTarget}
                  onChangeSpeakerTarget={(t) => onChangeSpeakerTarget?.(t)}
                  onAuthFetch={onAuthFetch}
                  onRefreshVault={onRefreshVault}
                  hardwareGuideContent={
                    <CaregiverVaultPanel activeTab="esp32" {...sharedPanelProps} />
                  }
                  evaluationContent={
                    <CaregiverVaultPanel activeTab="eval" {...sharedPanelProps} />
                  }
                  architectureContent={
                    <CaregiverVaultPanel
                      activeTab="architecture"
                      {...sharedPanelProps}
                    />
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Fixed Bottom Return Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center pointer-events-none">
        <button
          type="button"
          onClick={onBackHome}
          className="pointer-events-auto w-full max-w-5xl h-[58px] pb-safe bg-white dark:bg-[#131C3D] rounded-t-[26px] text-[15px] font-medium text-[#0066FF] dark:text-[#60A5FA] shadow-[0_-6px_24px_rgba(11,18,52,0.16)] hover:opacity-95 active:opacity-90 transition cursor-pointer"
        >
          {isEn ? "Back to Home" : "กลับสู่หน้าหลัก"}
        </button>
      </div>
    </div>
  );
};
