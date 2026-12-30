import React, { useState } from "react";
import { Mic, Square } from "lucide-react";
import type { SpokenLanguage } from "../types/assistant";

interface BottomVoiceComposerProps {
  language: SpokenLanguage;
  isLive: boolean;
  isActive: boolean;
  onStartSession: () => void;
  onStopSession: () => void;
  onSendText: (text: string) => void;
}

export const BottomVoiceComposer: React.FC<BottomVoiceComposerProps> = ({
  language,
  isLive,
  isActive,
  onStartSession,
  onStopSession,
  onSendText,
}) => {
  const isEn = language === "en";
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setDraft("");
  };

  return (
    <div className="bg-white dark:bg-[#131C3D] px-4 pt-3 pb-safe">
      <form
        onSubmit={handleSubmit}
        className="max-w-4xl mx-auto flex items-center gap-3 pb-1"
      >
        <button
          type="button"
          onClick={isActive ? onStopSession : onStartSession}
          aria-label={
            isActive
              ? isEn
                ? "Stop"
                : "หยุดสนทนา"
              : isEn
                ? "Start voice"
                : "เริ่มสนทนา"
          }
          className={`w-[54px] h-[54px] rounded-[18px] text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition ${
            isActive
              ? "bg-[#DC2626] hover:bg-[#B91C1C]"
              : "bg-[#0066FF] hover:bg-[#0052CC]"
          }`}
        >
          {isActive ? (
            <Square className="w-5 h-5 fill-white" />
          ) : (
            <Mic className="w-7 h-7" strokeWidth={2} />
          )}
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={!isLive}
          placeholder={
            isLive
              ? isEn
                ? "Type message..."
                : "พิมพ์ข้อความ..."
              : isEn
                ? "Tap mic before typing"
                : "แตะปุ่มไมโครโฟนก่อนพิมพ์"
          }
          className="flex-1 min-w-0 h-[54px] px-5 rounded-[18px] bg-[#DCDCDC] dark:bg-[#24305C] text-[16px] text-[#111827] dark:text-white placeholder:text-[#555555] dark:placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0066FF] disabled:opacity-90"
        />
      </form>
    </div>
  );
};
