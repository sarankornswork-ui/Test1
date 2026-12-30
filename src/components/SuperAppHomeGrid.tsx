import React from "react";
import {
  Brain,
  CalendarCheck2,
  ChevronRight,
  Cpu,
  Heart,
  Mic,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { CarePublicSummary, CareVaultSnapshot, SpokenLanguage } from "../types/assistant";

interface SuperAppHomeGridProps {
  language: SpokenLanguage;
  publicSummary: CarePublicSummary | null;
  vault?: CareVaultSnapshot | null;
  onOpenVoice: () => void;
  onOpenFactCheck: () => void;
  onOpenRoutines: () => void;
  onOpenDevices: () => void;
  onOpenActivity: () => void;
  isVoiceActive?: boolean;
}

export const SuperAppHomeGrid: React.FC<SuperAppHomeGridProps> = ({
  language,
  publicSummary,
  vault,
  onOpenVoice,
  onOpenFactCheck,
  onOpenRoutines,
  onOpenDevices,
  onOpenActivity,
  isVoiceActive = false,
}) => {
  const isEn = language === "en";

  const moodScore = vault?.dailySummaries?.[0]?.moodScore ?? 4.8;
  const completedRoutines =
    publicSummary?.routinesDoneToday ??
    (vault?.routines?.filter((r) => r.lastCompletedDate)?.length ?? 2);
  const totalRoutines = publicSummary?.routinesTotal ?? (vault?.routines?.length ?? 4);
  const esp32Connected =
    (publicSummary?.esp32OnlineCount ?? 0) > 0 || (vault?.esp32Devices?.length ?? 0) > 0;

  return (
    <div className="space-y-3">
      {/* Row 1: Primary action & fact-check (flat hairline grid, single accent) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenVoice}
          className="group text-left p-4 sm:p-5 h-[116px] sm:h-[132px] rounded-[8px] bg-[#132053] hover:bg-[#0E1840] border border-[#132053] text-white cursor-pointer flex flex-col justify-between transition-colors duration-150"
        >
          <div className="flex items-start justify-between">
            <Mic className="w-6 h-6 text-white" strokeWidth={1.9} />
            <ChevronRight className="w-4 h-4 text-white/50 group-hover:text-white transition-colors duration-150" />
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="font-thai-wide text-base sm:text-lg font-semibold tracking-tight truncate">
              {isEn ? "Voice AI" : "สนทนา"}
            </span>
            {isVoiceActive && (
              <span className="text-[11px] font-medium text-white/80 shrink-0">
                {isEn ? "Live" : "สด"}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenFactCheck}
          className="group text-left p-4 sm:p-5 h-[116px] sm:h-[132px] rounded-[8px] bg-white hover:bg-[#FCFCFA] border border-[#E5E5E2] hover:border-[#D0D0CA] cursor-pointer flex flex-col justify-between transition-colors duration-150"
        >
          <div className="flex items-start justify-between">
            <ShieldCheck className="w-6 h-6 text-[#141413]" strokeWidth={1.9} />
            <ChevronRight className="w-4 h-4 text-[#787872] group-hover:text-[#141413] transition-colors duration-150" />
          </div>

          <span className="font-thai-wide text-base sm:text-lg font-semibold text-[#141413] tracking-tight truncate">
            {isEn ? "Fact-Check" : "ตรวจข่าว"}
          </span>
        </button>
      </div>

      {/* Row 2: Compact secondary tools */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenRoutines}
          className="group px-4 h-[68px] sm:h-[76px] rounded-[8px] bg-white hover:bg-[#FCFCFA] border border-[#E5E5E2] hover:border-[#D0D0CA] flex items-center gap-3 text-left cursor-pointer transition-colors duration-150"
        >
          <CalendarCheck2 className="w-5 h-5 text-[#575753] group-hover:text-[#141413] shrink-0 transition-colors duration-150" strokeWidth={1.9} />
          <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
            <p className="font-thai-wide text-sm font-semibold text-[#141413] truncate">
              {isEn ? "Meds" : "ตารางยา"}
            </p>
            <p className="font-mono text-xs font-medium text-[#575753] tabular-nums shrink-0">
              {completedRoutines}/{totalRoutines}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenDevices}
          className="group px-4 h-[68px] sm:h-[76px] rounded-[8px] bg-white hover:bg-[#FCFCFA] border border-[#E5E5E2] hover:border-[#D0D0CA] flex items-center gap-3 text-left cursor-pointer transition-colors duration-150"
        >
          <Cpu className="w-5 h-5 text-[#575753] group-hover:text-[#141413] shrink-0 transition-colors duration-150" strokeWidth={1.9} />
          <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
            <p className="font-thai-wide text-sm font-semibold text-[#141413] truncate">
              {isEn ? "ESP32" : "ไม้เท้า"}
            </p>
            <p
              className={`text-xs font-medium shrink-0 ${
                esp32Connected ? "text-emerald-700" : "text-[#787872]"
              }`}
            >
              {esp32Connected ? (isEn ? "Online" : "เชื่อมต่อ") : (isEn ? "Ready" : "พร้อม")}
            </p>
          </div>
        </button>
      </div>

      {/* Row 3: Flat tabular metrics bar */}
      <button
        type="button"
        onClick={onOpenActivity}
        className="w-full h-[64px] px-2 sm:px-4 rounded-[8px] bg-white hover:bg-[#FCFCFA] border border-[#E5E5E2] hover:border-[#D0D0CA] grid grid-cols-3 items-center divide-x divide-[#E5E5E2] cursor-pointer transition-colors duration-150"
      >
        <div className="flex items-center justify-center gap-2 px-2">
          <Heart className="w-4 h-4 text-[#575753] shrink-0" strokeWidth={1.9} />
          <div className="text-left">
            <p className="font-mono text-sm sm:text-[15px] font-semibold text-[#141413] leading-none tabular-nums">
              {moodScore}
            </p>
            <p className="text-[11px] font-medium text-[#787872] mt-1">
              {isEn ? "Mood" : "อารมณ์"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 px-2">
          <Brain className="w-4 h-4 text-[#575753] shrink-0" strokeWidth={1.9} />
          <div className="text-left">
            <p className="font-mono text-sm sm:text-[15px] font-semibold text-[#141413] leading-none tabular-nums">
              3/3
            </p>
            <p className="text-[11px] font-medium text-[#787872] mt-1">
              {isEn ? "Memory" : "ความจำ"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 px-2">
          <Zap className="w-4 h-4 text-[#575753] shrink-0" strokeWidth={1.9} />
          <div className="text-left">
            <p className="font-mono text-sm sm:text-[15px] font-semibold text-[#141413] leading-none tabular-nums">
              SOS
            </p>
            <p className="text-[11px] font-medium text-[#787872] mt-1">
              {isEn ? "Ready" : "พร้อม"}
            </p>
          </div>
        </div>
      </button>
    </div>
  );
};
