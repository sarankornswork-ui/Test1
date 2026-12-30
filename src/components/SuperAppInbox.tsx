import React from "react";
import { ArrowLeft, ShieldAlert, VolumeX } from "lucide-react";
import type { CaregiverAlert, SpokenLanguage } from "../types/assistant";
import { BottomVoiceComposer } from "./BottomVoiceComposer";

interface SuperAppInboxProps {
  language: SpokenLanguage;
  alerts: CaregiverAlert[];
  onTriggerTestSos: () => void;
  onClearAlerts?: () => void;
  sirenPlaying?: boolean;
  onStopSiren?: () => void;
  onBack: () => void;
  isLive: boolean;
  isActive: boolean;
  onStartSession: () => void;
  onStopSession: () => void;
  onSendText: (text: string) => void;
}

interface NotificationEntry {
  id: string;
  title: string;
  timestamp: number;
  severity: "critical" | "high" | "medium" | "info";
}

function formatDateHeading(ts: number): string {
  const d = new Date(ts);
  const day = d.getDate();
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = months[d.getMonth()];
  const year = String(d.getFullYear()).slice(-2);
  return `${day} ${month} ${year}`;
}

function getDateKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sanitizeHardwareTerms(text: string): string {
  return text
    .replace(/ESP32-S3\s*\/\s*C6/gi, "NOLANCane")
    .replace(/ESP32-S3/gi, "NOLANCane")
    .replace(/ESP32-C6/gi, "NOLANCane")
    .replace(/ESP32/gi, "NOLANCane")
    .replace(/INMP441/gi, "NOLANCane")
    .replace(/MAX98357A/gi, "NOLANCane");
}

export const SuperAppInbox: React.FC<SuperAppInboxProps> = ({
  language,
  alerts,
  onTriggerTestSos,
  sirenPlaying,
  onStopSiren,
  onBack,
  isLive,
  isActive,
  onStartSession,
  onStopSession,
  onSendText,
}) => {
  const isEn = language === "en";

  const entries: NotificationEntry[] = alerts
    .map((a) => ({
      id: a.id,
      title: sanitizeHardwareTerms(isEn ? a.excerpt || a.summary : a.summary),
      timestamp: a.timestamp || Date.now(),
      severity: a.severity,
    }))
    .sort((a, b) => b.timestamp - a.timestamp);

  // Group notifications by day
  const groups: Array<{ dateKey: string; label: string; items: NotificationEntry[] }> = [];
  for (const item of entries) {
    const key = getDateKey(item.timestamp);
    let group = groups.find((g) => g.dateKey === key);
    if (!group) {
      group = {
        dateKey: key,
        label: formatDateHeading(item.timestamp),
        items: [],
      };
      groups.push(group);
    }
    group.items.push(item);
  }

  return (
    <div className="min-h-screen bg-[#1B2A6B] dark:bg-[#0C1229] flex flex-col">
      {/* Header matching Notification_Center_23133989.png */}
      <header className="pt-safe shrink-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label={isEn ? "Back" : "กลับ"}
              className="w-9 h-9 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer -ml-1 shrink-0"
            >
              <ArrowLeft className="w-7 h-7" strokeWidth={2.2} />
            </button>
            <h1 className="text-[22px] font-medium text-white tracking-tight truncate">
              {isEn ? "Notifications" : "การแจ้งเตือน"}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {sirenPlaying && onStopSiren && (
              <button
                type="button"
                onClick={onStopSiren}
                className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-[12px] font-normal inline-flex items-center gap-1 cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>{isEn ? "Mute" : "ปิดเสียง"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTriggerTestSos}
              className="h-8 px-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full white rounded-top sheet */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#131C3D] rounded-t-[32px] overflow-hidden max-w-4xl w-full mx-auto">
        <div className="flex-1 overflow-y-auto pt-4 pb-6">
          {groups.length === 0 ? (
            <div className="px-6 py-12 text-center text-[15px] font-medium text-[#6B7280] dark:text-slate-400">
              {isEn ? "No notifications" : "ไม่มีการแจ้งเตือน"}
            </div>
          ) : (
            <div>
              {groups.map((group) => (
                <section
                  key={group.dateKey}
                  className="border-b-2 border-[#0066FF] dark:border-[#2575FF] px-5 pt-4 pb-5"
                >
                  <h2 className="text-[14px] font-normal text-[#111827] dark:text-white mb-3 tabular-nums">
                    {group.label}
                  </h2>

                  <div className="space-y-3">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                              item.severity === "critical"
                                ? "bg-[#DC2626]"
                                : item.severity === "high"
                                  ? "bg-[#F59E0B]"
                                  : "bg-[#0066FF]"
                            }`}
                          />
                          <p className="text-[15px] font-medium text-[#111827] dark:text-slate-100 leading-snug">
                            {item.title}
                          </p>
                        </div>
                        <span className="text-[12px] font-mono text-[#6B7280] dark:text-slate-400 tabular-nums shrink-0 mt-0.5">
                          {formatTime(item.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Fixed bottom composer bar matching Notification_Center_23133989.png */}
        <BottomVoiceComposer
          language={language}
          isLive={isLive}
          isActive={isActive}
          onStartSession={onStartSession}
          onStopSession={onStopSession}
          onSendText={onSendText}
        />
      </div>
    </div>
  );
};
