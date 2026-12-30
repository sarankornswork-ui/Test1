import React, { useState } from "react";
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  Cpu,
  Layers,
  Mic,
  Plus,
  Siren,
  Volume2,
  WifiOff,
  Wrench,
} from "lucide-react";
import { CaregiverDisclosureCard } from "./CaregiverDisclosureCard";
import type {
  CareVaultSnapshot,
  SpeakerOutputTarget,
  SpokenLanguage,
} from "../types/assistant";

interface CaregiverDevicePageProps {
  language: SpokenLanguage;
  vault: CareVaultSnapshot;
  deviceOnline: boolean;
  hasHardwareMic: boolean;
  speakerTarget: SpeakerOutputTarget;
  onChangeSpeakerTarget: (target: SpeakerOutputTarget) => void;
  onAuthFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onRefreshVault: () => Promise<void>;
  hardwareGuideContent: React.ReactNode;
  evaluationContent: React.ReactNode;
  architectureContent: React.ReactNode;
}

export const CaregiverDevicePage: React.FC<CaregiverDevicePageProps> = ({
  language,
  vault,
  deviceOnline,
  hasHardwareMic,
  speakerTarget,
  onChangeSpeakerTarget,
  onAuthFetch,
  onRefreshVault,
  hardwareGuideContent,
  evaluationContent,
  architectureContent,
}) => {
  const isEn = language === "en";
  const [deviceName, setDeviceName] = useState("");
  const [creating, setCreating] = useState(false);
  const [revealedToken, setRevealedToken] = useState<{
    name: string;
    token: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simBusy, setSimBusy] = useState(false);
  const [simMsg, setSimMsg] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = deviceName.trim() || "NOLANCane";
    setCreating(true);
    try {
      const res = await onAuthFetch("/api/care/esp32/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: label, boardModel: "esp32-c6" }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string };
      if (res.ok && data.ok && data.token) {
        setRevealedToken({ name: label, token: data.token });
        setDeviceName("");
        await onRefreshVault();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    await onAuthFetch(`/api/care/esp32/devices/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await onRefreshVault();
  };

  const handleSimulate = async (action: "start" | "stop" | "sos") => {
    setSimBusy(true);
    setSimMsg(null);
    try {
      const res = await onAuthFetch("/api/care/esp32/simulate-button", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setSimMsg(
          action === "sos"
            ? isEn
              ? "SOS alert triggered."
              : "ส่งสัญญาณฉุกเฉิน SOS ทดสอบแล้ว"
            : action === "start"
              ? isEn
                ? "Conversation started."
                : "ส่งคำสั่งเริ่มสนทนาแล้ว"
              : isEn
                ? "Conversation stopped."
                : "ส่งคำสั่งหยุดสนทนาแล้ว"
        );
      }
    } finally {
      setSimBusy(false);
    }
  };

  const routingOptions: Array<{
    id: SpeakerOutputTarget;
    labelTh: string;
    labelEn: string;
  }> = [
    { id: "esp32_only", labelTh: "NOLANCane", labelEn: "NOLANCane" },
    { id: "both", labelTh: "ทั้งสองฝั่ง", labelEn: "Both" },
    { id: "browser_only", labelTh: "เครื่องนี้", labelEn: "This device" },
  ];

  return (
    <div className="space-y-4">
      {/* Tier 1: Hero Connection & Auto Audio Routing Card */}
      <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                deviceOnline
                  ? "bg-[#EFF6FF] dark:bg-[#0066FF]/25 text-[#0066FF] dark:text-[#60A5FA]"
                  : "bg-[#F3F4F6] dark:bg-white/10 text-[#6B7280] dark:text-white/55"
              }`}
            >
              {deviceOnline ? (
                <Activity className="w-5 h-5" strokeWidth={1.8} />
              ) : (
                <WifiOff className="w-5 h-5" strokeWidth={1.8} />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-[19px] font-medium text-[#111827] dark:text-white leading-tight">
                NOLANCane
              </h2>
              <p
                className={`text-[13px] font-normal mt-0.5 ${
                  deviceOnline
                    ? "text-[#059669] dark:text-[#34D399]"
                    : "text-[#6B7280] dark:text-white/55"
                }`}
              >
                {deviceOnline
                  ? isEn
                    ? "Online · Ready"
                    : "ออนไลน์ · พร้อมใช้งาน"
                  : isEn
                    ? "Offline"
                    : "ออฟไลน์"}
              </p>
            </div>
          </div>

          <span className="text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums">
            {vault.esp32Devices.length} {isEn ? "paired" : "อุปกรณ์"}
          </span>
        </div>

        {/* Auto Audio Routing Summary */}
        <div className="pt-4 border-t border-[#F1F5F9] dark:border-white/10 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
            <div className="flex items-center gap-2 text-[#374151] dark:text-white/85">
              <Mic className="w-4 h-4 text-[#0066FF] dark:text-[#60A5FA] shrink-0" strokeWidth={1.8} />
              <span>
                {hasHardwareMic
                  ? isEn
                    ? "Microphone: NOLANCane (auto)"
                    : "ไมโครโฟน: NOLANCane (อัตโนมัติ)"
                  : isEn
                    ? "Microphone: This device"
                    : "ไมโครโฟน: เครื่องนี้"}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[#374151] dark:text-white/85">
              <Volume2 className="w-4 h-4 text-[#0066FF] dark:text-[#60A5FA] shrink-0" strokeWidth={1.8} />
              <span>
                {speakerTarget === "esp32_only"
                  ? isEn
                    ? "Speaker: NOLANCane (auto)"
                    : "ลำโพง: NOLANCane (อัตโนมัติ)"
                  : speakerTarget === "both"
                    ? isEn
                      ? "Speaker: Both"
                      : "ลำโพง: ทั้งสองฝั่ง"
                    : isEn
                      ? "Speaker: This device"
                      : "ลำโพง: เครื่องนี้"}
              </span>
            </div>
          </div>

          {/* Clean segmented speaker output override */}
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#F3F4F6] dark:bg-[#24305C] w-full sm:w-fit">
            {routingOptions.map((opt) => {
              const active = speakerTarget === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeSpeakerTarget(opt.id)}
                  className={`flex-1 sm:flex-initial min-h-[38px] px-4 rounded-xl text-[13px] font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white dark:bg-[#0066FF] text-[#1B2A6B] dark:text-white shadow-xs"
                      : "text-[#6B7280] dark:text-white/70 hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  {isEn ? opt.labelEn : opt.labelTh}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tier 2: Paired Devices + Quick Test (2-col on iPad/Laptop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-4">
          <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
            {isEn ? "Paired Devices" : "อุปกรณ์ที่เชื่อมต่อ"}
          </h2>

          <form onSubmit={handleCreateToken} className="flex items-center gap-2">
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder={isEn ? "Device name" : "ตั้งชื่ออุปกรณ์ เช่น ห้องนั่งเล่น"}
              className="flex-1 min-w-0 h-11 px-3.5 rounded-2xl bg-[#F3F4F6] dark:bg-[#24305C] text-[14px] font-normal text-[#111827] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#0066FF]/40"
            />
            <button
              type="submit"
              disabled={creating}
              className="min-h-[44px] px-4 rounded-2xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" strokeWidth={1.8} />
              <span>{isEn ? "Add" : "เพิ่ม"}</span>
            </button>
          </form>

          {revealedToken && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/15 flex items-center justify-between gap-2">
              <code className="text-[12px] font-mono text-amber-900 dark:text-amber-200 truncate flex-1 min-w-0">
                {revealedToken.token}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy("new", revealedToken.token)}
                className="min-h-[34px] px-3 rounded-xl bg-white dark:bg-white/10 text-[12px] font-medium text-amber-900 dark:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedKey === "new" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === "new" ? "แล้ว" : "คัดลอก"}</span>
              </button>
            </div>
          )}

          {vault.esp32Devices.length === 0 ? (
            <p className="py-5 text-center text-[13px] font-normal text-[#6B7280] dark:text-white/60">
              {isEn ? "No devices paired yet." : "ยังไม่มีอุปกรณ์ที่ลงทะเบียน"}
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-white/10">
              {vault.esp32Devices.map((dev) => (
                <div
                  key={dev.id}
                  className="py-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-normal text-[#111827] dark:text-white truncate">
                      {dev.name}
                    </p>
                    <p
                      className={`text-[12px] font-normal ${
                        dev.connected
                          ? "text-[#059669] dark:text-[#34D399]"
                          : "text-[#6B7280] dark:text-white/55"
                      }`}
                    >
                      {dev.connected
                        ? isEn
                          ? "Online"
                          : "ออนไลน์"
                        : isEn
                          ? "Offline"
                          : "ออฟไลน์"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {dev.rawToken && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(dev.id, dev.rawToken!)}
                        className="min-h-[34px] px-3 rounded-full bg-[#F3F4F6] dark:bg-white/10 text-[12px] font-normal text-[#374151] dark:text-white/85 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === dev.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === dev.id ? "แล้ว" : "รหัส"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleRevoke(dev.id)}
                      className="min-h-[34px] px-3 rounded-full bg-[#F3F4F6] dark:bg-white/10 hover:bg-red-50 dark:hover:bg-red-500/20 text-[12px] font-normal text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
                    >
                      {isEn ? "Remove" : "ลบ"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
              {isEn ? "Quick Test" : "ทดสอบการสั่งงาน"}
            </h2>
            <p className="text-[13px] font-normal text-[#6B7280] dark:text-white/60">
              {isEn
                ? "Simulate button press and emergency alert."
                : "จำลองการกดปุ่มบนไม้เท้าและสัญญาณฉุกเฉิน"}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={simBusy}
              onClick={() => void handleSimulate("start")}
              className="min-h-[48px] px-4 rounded-2xl bg-[#EFF6FF] dark:bg-[#0066FF]/20 hover:bg-[#DBEAFE] dark:hover:bg-[#0066FF]/30 text-[#0066FF] dark:text-[#60A5FA] text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Cpu className="w-4 h-4" strokeWidth={1.8} />
              <span>{isEn ? "Test Start" : "เริ่มสนทนา"}</span>
            </button>

            <button
              type="button"
              disabled={simBusy}
              onClick={() => void handleSimulate("sos")}
              className="min-h-[48px] px-4 rounded-2xl bg-red-50 dark:bg-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/30 text-[#DC2626] dark:text-[#F87171] text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Siren className="w-4 h-4" strokeWidth={1.8} />
              <span>{isEn ? "Test SOS" : "ทดสอบ SOS"}</span>
            </button>
          </div>

          {simMsg && (
            <p className="text-[12px] font-normal text-[#4B5563] dark:text-white/75 text-center">
              {simMsg}
            </p>
          )}
        </section>
      </div>

      {/* Tier 3: Collapsed Technical & Research Modules (Zero Clutter by Default) */}
      <div className="space-y-3">
        <CaregiverDisclosureCard
          title={isEn ? "Setup Guide & Firmware" : "คู่มือติดตั้งและโค้ดอุปกรณ์"}
          subtitle={
            isEn
              ? "Wiring, drivers, and firmware code"
              : "ตารางการเชื่อมต่อและโค้ดสำหรับติดตั้ง"
          }
          icon={<Wrench className="w-4 h-4" strokeWidth={1.8} />}
        >
          <div className="pt-3">{hardwareGuideContent}</div>
        </CaregiverDisclosureCard>

        <CaregiverDisclosureCard
          title={isEn ? "Project Evaluation" : "วัดผลโครงงาน"}
          subtitle={
            isEn
              ? "Latency, trials & CSV exports"
              : "ผลการทดสอบ สถิติ และส่งออกไฟล์ CSV"
          }
          icon={<BarChart3 className="w-4 h-4" strokeWidth={1.8} />}
        >
          <div className="pt-3">{evaluationContent}</div>
        </CaregiverDisclosureCard>

        <CaregiverDisclosureCard
          title={isEn ? "System Architecture" : "สถาปัตยกรรมระบบ"}
          subtitle={
            isEn
              ? "Security pipeline & encryption details"
              : "โครงสร้างความปลอดภัยและการเข้ารหัสข้อมูล"
          }
          icon={<Layers className="w-4 h-4" strokeWidth={1.8} />}
        >
          <div className="pt-3">{architectureContent}</div>
        </CaregiverDisclosureCard>
      </div>
    </div>
  );
};
