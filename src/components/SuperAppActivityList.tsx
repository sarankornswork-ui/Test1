import React, { useState } from "react";
import {
  Brain,
  CalendarCheck2,
  ChevronRight,
  Mic,
  Search,
  ShieldCheck,
} from "lucide-react";
import type {
  CarePublicSummary,
  CareVaultSnapshot,
  SpokenLanguage,
  TranscriptEntry,
} from "../types/assistant";

type CategoryFilter = "all" | "voice" | "meds" | "factcheck" | "memory";

interface ActivityItem {
  id: string;
  category: "voice" | "meds" | "factcheck" | "memory";
  titleTh: string;
  titleEn: string;
  timeTh: string;
  timeEn: string;
  statusType: "completed" | "ongoing" | "alert";
  metricTop: string;
  onActionClick?: () => void;
}

interface SuperAppActivityListProps {
  language: SpokenLanguage;
  publicSummary: CarePublicSummary | null;
  vault: CareVaultSnapshot | null;
  allArchivedEntries?: TranscriptEntry[];
  onOpenVoiceChat: () => void;
  onOpenRoutines: () => void;
  onOpenFactCheck: () => void;
}

export const SuperAppActivityList: React.FC<SuperAppActivityListProps> = ({
  language,
  onOpenVoiceChat,
  onOpenRoutines,
  onOpenFactCheck,
}) => {
  const isEn = language === "en";
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const activities: ActivityItem[] = [
    {
      id: "act-voice-today",
      category: "voice",
      titleTh: "สนทนาเสียง",
      titleEn: "Voice Chat",
      timeTh: "09:15",
      timeEn: "09:15 AM",
      statusType: "completed",
      metricTop: "4.8",
      onActionClick: onOpenVoiceChat,
    },
    {
      id: "act-meds-morning",
      category: "meds",
      titleTh: "ยาเช้า",
      titleEn: "Morning Meds",
      timeTh: "08:30",
      timeEn: "08:30 AM",
      statusType: "completed",
      metricTop: "100%",
      onActionClick: onOpenRoutines,
    },
    {
      id: "act-meds-noon",
      category: "meds",
      titleTh: "วิตามินกลางวัน",
      titleEn: "Midday Vitamins",
      timeTh: "12:30",
      timeEn: "12:30 PM",
      statusType: "ongoing",
      metricTop: "12:30",
      onActionClick: onOpenRoutines,
    },
    {
      id: "act-fc-pension",
      category: "factcheck",
      titleTh: "ตรวจลิงก์ต้องสงสัย",
      titleEn: "Scam Link Check",
      timeTh: "เมื่อวาน",
      timeEn: "Yesterday",
      statusType: "alert",
      metricTop: "เตือน",
      onActionClick: onOpenFactCheck,
    },
    {
      id: "act-mem-words",
      category: "memory",
      titleTh: "ฝึกจำ 3 คำ",
      titleEn: "Memory Drill",
      timeTh: "เมื่อวาน",
      timeEn: "Yesterday",
      statusType: "completed",
      metricTop: "3/3",
      onActionClick: onOpenVoiceChat,
    },
  ];

  const filteredActivities = activities.filter((item) => {
    if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        item.titleTh.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const FILTERS: Array<{
    id: CategoryFilter;
    labelTh: string;
    labelEn: string;
  }> = [
    { id: "all", labelTh: "ทั้งหมด", labelEn: "All" },
    { id: "voice", labelTh: "เสียง", labelEn: "Voice" },
    { id: "meds", labelTh: "ยา", labelEn: "Meds" },
    { id: "factcheck", labelTh: "ข่าว", labelEn: "Verify" },
    { id: "memory", labelTh: "ความจำ", labelEn: "Memory" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-thai-wide text-xl font-bold text-[#141413]">
          {isEn ? "Activity" : "กิจกรรม"}
        </h2>

        <div className="relative w-44 sm:w-56">
          <Search className="w-3.5 h-3.5 text-[#787872] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isEn ? "Search" : "ค้นหา"}
            className="w-full h-9 pl-8 pr-3 rounded-[6px] bg-white border border-[#E5E5E2] text-xs font-medium text-[#141413] placeholder:text-[#787872] focus:outline-none focus:border-[#132053] transition-colors duration-150"
          />
        </div>
      </div>

      {/* Crisp flat segmented filter bar */}
      <div className="flex items-center gap-1 p-1 rounded-[8px] bg-[#EFEFEC] border border-[#E5E5E2] overflow-x-auto no-scrollbar">
        {FILTERS.map((chip) => {
          const isActive = categoryFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setCategoryFilter(chip.id)}
              className={`flex-1 min-w-[60px] h-8 px-3 rounded-[6px] text-xs cursor-pointer whitespace-nowrap select-none transition-colors duration-150 font-thai-wide ${
                isActive
                  ? "bg-white text-[#141413] font-semibold border border-[#E5E5E2]"
                  : "text-[#575753] font-medium hover:text-[#141413] border border-transparent"
              }`}
            >
              {isEn ? chip.labelEn : chip.labelTh}
            </button>
          );
        })}
      </div>

      {/* Clean hairline list */}
      <div className="bg-white border border-[#E5E5E2] rounded-[8px] divide-y divide-[#E5E5E2] overflow-hidden">
        {filteredActivities.length === 0 ? (
          <div className="p-10 text-center text-xs font-medium text-[#787872]">
            {isEn ? "Empty" : "ไม่มีรายการ"}
          </div>
        ) : (
          filteredActivities.map((act) => {
            const isAlert = act.statusType === "alert";
            const CategoryIcon =
              act.category === "voice"
                ? Mic
                : act.category === "meds"
                  ? CalendarCheck2
                  : act.category === "factcheck"
                    ? ShieldCheck
                    : Brain;

            return (
              <button
                key={act.id}
                type="button"
                onClick={act.onActionClick}
                className="w-full px-4 py-3 hover:bg-[#F7F7F5] transition-colors duration-150 flex items-center gap-3.5 text-left cursor-pointer"
              >
                <div
                  className={`w-9 h-9 rounded-[6px] border flex items-center justify-center shrink-0 ${
                    isAlert
                      ? "bg-rose-50 border-rose-200 text-rose-700"
                      : "bg-[#F7F7F5] border-[#E5E5E2] text-[#141413]"
                  }`}
                >
                  <CategoryIcon className="w-4 h-4" strokeWidth={1.9} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-thai-wide text-sm font-semibold text-[#141413] truncate">
                    {isEn ? act.titleEn : act.titleTh}
                  </p>
                  <p className="text-xs text-[#787872] tabular-nums mt-0.5">
                    {isEn ? act.timeEn : act.timeTh}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isAlert ? "text-rose-700" : "text-[#141413]"
                    }`}
                  >
                    {act.metricTop}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#A3A39E]" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
