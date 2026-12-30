import React from "react";
import {
  Bell,
  Home,
  MoreHorizontal,
  ReceiptText,
} from "lucide-react";
import type { SpokenLanguage } from "../types/assistant";

export type SuperAppTab = "home" | "activity" | "inbox" | "profile";

interface SuperAppBottomNavProps {
  activeTab: SuperAppTab;
  onSelectTab: (tab: SuperAppTab) => void;
  language: SpokenLanguage;
  unreadCount?: number;
}

export const SuperAppBottomNav: React.FC<SuperAppBottomNavProps> = ({
  activeTab,
  onSelectTab,
  language,
  unreadCount = 0,
}) => {
  const isEn = language === "en";

  const TABS: Array<{
    id: SuperAppTab;
    labelTh: string;
    labelEn: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    {
      id: "home",
      labelTh: "หน้าหลัก",
      labelEn: "Home",
      Icon: Home,
    },
    {
      id: "activity",
      labelTh: "กิจกรรม",
      labelEn: "Activity",
      Icon: ReceiptText,
    },
    {
      id: "inbox",
      labelTh: "แจ้งเตือน",
      labelEn: "Inbox",
      Icon: Bell,
    },
    {
      id: "profile",
      labelTh: "เพิ่มเติม",
      labelEn: "More",
      Icon: MoreHorizontal,
    },
  ];

  return (
    <nav
      aria-label={isEn ? "Bottom Navigation" : "แถบนำทางหลัก"}
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E5E2] pb-safe"
    >
      <div className="max-w-4xl mx-auto h-14 grid grid-cols-4 items-stretch px-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const { Icon } = tab;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none transition-colors duration-150 ${
                isActive
                  ? "text-[#132053]"
                  : "text-[#787872] hover:text-[#141413]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] bg-[#132053]"
                />
              )}

              <div className="relative">
                <Icon
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                {tab.id === "inbox" && unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white" />
                )}
              </div>

              <span
                className={`font-thai-wide text-[11px] leading-none whitespace-nowrap mt-0.5 ${
                  isActive ? "font-semibold" : "font-medium"
                }`}
              >
                {isEn ? tab.labelEn : tab.labelTh}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
