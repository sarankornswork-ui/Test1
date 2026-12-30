import React, { useRef } from "react";
import {
  Calendar,
  ChevronRight,
  ClipboardList,
  Cpu,
  Edit3,
  FileText,
  Lock,
  RotateCcw,
  ShieldCheck,
  Unlock,
  Upload,
  User,
} from "lucide-react";
import type { CareTabId } from "./CaregiverVaultPanel";
import type { CareVaultSnapshot, SpokenLanguage } from "../types/assistant";

interface SuperAppProfileProps {
  language: SpokenLanguage;
  vault: CareVaultSnapshot | null;
  onNavigateCareTab: (tab: CareTabId) => void;
  hasCareToken: boolean;
  onUnlockVault: () => void;
  onLockVault: () => void;
  currentAppLogo: string;
  onUpdateAppLogo: (url: string) => void;
}

export const SuperAppProfile: React.FC<SuperAppProfileProps> = ({
  language,
  vault,
  onNavigateCareTab,
  hasCareToken,
  onUnlockVault,
  onLockVault,
  currentAppLogo,
  onUpdateAppLogo,
}) => {
  const isEn = language === "en";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const patientName = vault?.profile?.fullName || (isEn ? "Grandmother Somsri" : "คุณยายสมศรี");
  const patientAge = vault?.profile?.age || 72;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) onUpdateAppLogo(result);
    };
    reader.readAsDataURL(file);
  };

  const primaryActions: Array<{
    tab: CareTabId;
    labelTh: string;
    labelEn: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { tab: "profile", labelTh: "ข้อมูล", labelEn: "Profile", Icon: User },
    { tab: "routines", labelTh: "ตารางยา", labelEn: "Meds", Icon: Calendar },
    { tab: "logs", labelTh: "ประวัติ", labelEn: "Logs", Icon: ClipboardList },
  ];

  const systemRows: Array<{
    tab: CareTabId;
    labelTh: string;
    labelEn: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { tab: "esp32", labelTh: "อุปกรณ์ ESP32", labelEn: "ESP32 Hardware", Icon: Cpu },
    { tab: "eval", labelTh: "ผลประเมิน", labelEn: "Evaluation", Icon: FileText },
    { tab: "architecture", labelTh: "สถาปัตยกรรม", labelEn: "Architecture", Icon: ShieldCheck },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Profile Row */}
      <div className="rounded-[8px] bg-white border border-[#E5E5E2] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[8px] bg-[#132053] p-0.5 overflow-hidden shrink-0">
            <img
              src={currentAppLogo}
              alt="Logo"
              className="w-full h-full object-contain rounded-[6px]"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/assets/nolancane-mark.png";
              }}
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-thai-wide text-base sm:text-lg font-bold text-[#141413] truncate">
              {patientName}
            </h2>
            <p className="text-xs text-[#575753] mt-0.5 tabular-nums">
              {patientAge} {isEn ? "yrs" : "ปี"} · {hasCareToken ? (isEn ? "Unlocked" : "ปลดล็อก") : (isEn ? "Locked" : "ล็อก")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={hasCareToken ? onLockVault : onUnlockVault}
            aria-label={hasCareToken ? "Lock" : "Unlock"}
            className={`w-9 h-9 rounded-[6px] border flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              hasCareToken
                ? "bg-[#132053] border-[#132053] text-white hover:bg-[#0E1840]"
                : "bg-white border-[#E5E5E2] text-[#141413] hover:border-[#D0D0CA] hover:bg-[#F7F7F5]"
            }`}
          >
            {hasCareToken ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigateCareTab("profile")}
            aria-label={isEn ? "Edit" : "แก้ไข"}
            className="w-9 h-9 rounded-[6px] bg-white border border-[#E5E5E2] text-[#141413] hover:border-[#D0D0CA] hover:bg-[#F7F7F5] flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Column Quick Actions */}
      <div className="grid grid-cols-3 gap-3">
        {primaryActions.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigateCareTab(item.tab)}
              className="py-4 px-2 rounded-[8px] bg-white border border-[#E5E5E2] hover:border-[#D0D0CA] hover:bg-[#FCFCFA] flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors duration-150"
            >
              <Icon className="w-5 h-5 text-[#141413]" strokeWidth={1.9} />
              <span className="font-thai-wide text-xs font-semibold text-[#141413] whitespace-nowrap">
                {isEn ? item.labelEn : item.labelTh}
              </span>
            </button>
          );
        })}
      </div>

      {/* System Rows */}
      <div className="rounded-[8px] bg-white border border-[#E5E5E2] divide-y divide-[#E5E5E2] overflow-hidden">
        {systemRows.map((row) => {
          const Icon = row.Icon;
          return (
            <button
              key={row.tab}
              type="button"
              onClick={() => onNavigateCareTab(row.tab)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F7F7F5] transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-[#575753]" strokeWidth={1.9} />
                <span className="font-thai-wide text-sm font-semibold text-[#141413]">
                  {isEn ? row.labelEn : row.labelTh}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#A3A39E]" />
            </button>
          );
        })}
      </div>

      {/* App Icon Control */}
      <div className="rounded-[8px] bg-white border border-[#E5E5E2] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[6px] bg-[#132053] p-0.5 overflow-hidden shrink-0">
            <img
              src={currentAppLogo}
              alt="Icon"
              className="w-full h-full object-contain rounded-[4px]"
            />
          </div>
          <span className="font-thai-wide text-sm font-semibold text-[#141413]">
            {isEn ? "App Icon" : "โลโก้แอป"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-3 rounded-[6px] bg-[#132053] hover:bg-[#0E1840] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isEn ? "Upload" : "เปลี่ยน"}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateAppLogo("/assets/aistudio/IMG_5872_a11c2d4f.jpeg")}
            aria-label={isEn ? "Reset" : "รีเซ็ต"}
            className="w-8 h-8 rounded-[6px] bg-white border border-[#E5E5E2] hover:border-[#D0D0CA] hover:bg-[#F7F7F5] text-[#575753] flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
