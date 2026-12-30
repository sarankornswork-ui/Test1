import React, { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Delete, PlusSquare, Share2, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import {
  careNotificationService,
  type CareNotificationStatus,
} from "../services/careNotificationService";
import { PadlockIcon } from "./SuperAppHeader";
import type { SpokenLanguage } from "../types/assistant";

export type AppThemeMode = "light" | "dark";

interface SettingsScreenProps {
  language: SpokenLanguage;
  onChangeLanguage: (lang: SpokenLanguage) => void;
  themeMode: AppThemeMode;
  onChangeThemeMode: (mode: AppThemeMode) => void;
  hasCareToken: boolean;
  activeProfileName: string;
  onToggleProfileLock: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  language,
  onChangeLanguage,
  themeMode,
  onChangeThemeMode,
  hasCareToken,
  activeProfileName,
  onToggleProfileLock,
  onBack,
}) => {
  const isEn = language === "en";
  const [section, setSection] = useState<"root" | "profile" | "passcode" | "general" | "pwa">(
    "root"
  );

  // Change Passcode state (current -> new -> confirm)
  const [pinStep, setPinStep] = useState<"current" | "new" | "confirm">("current");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinSaving, setPinSaving] = useState(false);
  const [pinMessage, setPinMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // PWA & Notification state (real hooks/services)
  const { isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIosModal, setShowIosModal] = useState(false);
  const [notifStatus, setNotifStatus] = useState<CareNotificationStatus>(() =>
    careNotificationService.getPermissionStatus()
  );
  const [pwaFeedback, setPwaFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNotifStatus(careNotificationService.getPermissionStatus());
  }, [section]);

  const resetPasscodeFlow = () => {
    setPinStep("current");
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPinMessage(null);
  };

  const activePinValue =
    pinStep === "current" ? currentPin : pinStep === "new" ? newPin : confirmPin;

  const submitChangePasscode = async (oldCode: string, nextCode: string) => {
    setPinSaving(true);
    setPinMessage(null);
    try {
      const res = await fetch("/api/care/auth/change-passcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ currentPasscode: oldCode, newPasscode: nextCode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPinMessage({
          ok: false,
          text: isEn
            ? "Current passcode is incorrect"
            : data.error || "รหัสผ่านเดิมไม่ถูกต้อง",
        });
        setPinStep("current");
        setCurrentPin("");
        setNewPin("");
        setConfirmPin("");
        return;
      }
      setPinMessage({
        ok: true,
        text: isEn ? "Passcode updated" : "เปลี่ยนรหัสผ่านสำเร็จ",
      });
      setPinStep("current");
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
    } catch {
      setPinMessage({
        ok: false,
        text: isEn ? "Connection error" : "เชื่อมต่อไม่สำเร็จ",
      });
    } finally {
      setPinSaving(false);
    }
  };

  const handlePinDigit = (digit: string) => {
    if (pinSaving || activePinValue.length >= 6) return;
    setPinMessage(null);
    const next = activePinValue + digit;

    if (pinStep === "current") {
      setCurrentPin(next);
      if (next.length === 6) setPinStep("new");
      return;
    }

    if (pinStep === "new") {
      setNewPin(next);
      if (next.length === 6) setPinStep("confirm");
      return;
    }

    setConfirmPin(next);
    if (next.length === 6) {
      if (next !== newPin) {
        setPinMessage({
          ok: false,
          text: isEn ? "New passcodes do not match" : "รหัสผ่านใหม่ไม่ตรงกัน",
        });
        setNewPin("");
        setConfirmPin("");
        setPinStep("new");
        return;
      }
      void submitChangePasscode(currentPin, next);
    }
  };

  const handlePinBackspace = () => {
    if (pinSaving) return;
    setPinMessage(null);
    if (pinStep === "current") {
      setCurrentPin((p) => p.slice(0, -1));
    } else if (pinStep === "new") {
      setNewPin((p) => p.slice(0, -1));
    } else {
      setConfirmPin((p) => p.slice(0, -1));
    }
  };

  const handleInstall = async () => {
    if (isInstalled) return;
    if (isIOS) {
      setShowIosModal(true);
      return;
    }
    await promptInstall();
  };

  const handleNotificationAction = async () => {
    if (notifStatus !== "granted") {
      const next = await careNotificationService.requestPermission();
      setNotifStatus(next);
      setPwaFeedback(
        next === "granted"
          ? isEn
            ? "Notifications enabled"
            : "เปิดการแจ้งเตือนแล้ว"
          : isEn
            ? "Permission required"
            : "กรุณาอนุญาตการแจ้งเตือน"
      );
      window.setTimeout(() => setPwaFeedback(null), 3500);
      return;
    }

    const res = await careNotificationService.sendTestSosNotification();
    setPwaFeedback(
      res.ok
        ? isEn
          ? "Test SOS sent"
          : "ส่งทดสอบ SOS แล้ว"
        : isEn
          ? "Permission required"
          : "กรุณาอนุญาตการแจ้งเตือน"
    );
    window.setTimeout(() => setPwaFeedback(null), 3500);
  };

  const headerTitle =
    section === "profile"
      ? isEn
        ? "Profile"
        : "โปรไฟล์"
      : section === "passcode"
        ? isEn
          ? "Passcode"
          : "เปลี่ยนรหัสผ่าน"
        : section === "general"
          ? isEn
            ? "General"
            : "ทั่วไป"
          : section === "pwa"
            ? "PWA"
            : isEn
              ? "Settings"
              : "การตั้งค่า";

  const handleBackPress = () => {
    if (section === "passcode") {
      resetPasscodeFlow();
      setSection("profile");
    } else if (section !== "root") {
      setSection("root");
    } else {
      onBack();
    }
  };

  return (
    <div className="min-h-screen bg-[#1B2A6B] dark:bg-[#0C1229] text-white flex flex-col">
      {/* Header */}
      <header className="pt-safe shrink-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-20 flex items-center gap-4">
          <button
            type="button"
            onClick={handleBackPress}
            aria-label={isEn ? "Back" : "กลับ"}
            className="w-9 h-9 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer -ml-1"
          >
            <ArrowLeft className="w-6 h-6" strokeWidth={1.7} />
          </button>
          <h1 className="text-[21px] font-normal tracking-tight">{headerTitle}</h1>
        </div>
      </header>

      {/* Body */}
      {section === "passcode" ? (
        <div className="flex-1 flex flex-col justify-between">
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-6">
            <p className="text-[16px] font-normal text-white/95">
              {pinStep === "current"
                ? isEn
                  ? "Enter current passcode"
                  : "ใส่รหัสผ่านเดิม"
                : pinStep === "new"
                  ? isEn
                    ? "Enter new passcode"
                    : "ตั้งรหัสผ่านใหม่"
                  : isEn
                    ? "Confirm new passcode"
                    : "ยืนยันรหัสผ่านใหม่"}
            </p>

            <div className="flex items-center gap-4 mt-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-3.5 h-3.5 rounded-full transition-transform duration-150 ${
                    i < activePinValue.length ? "bg-white scale-110" : "bg-[#0066FF]"
                  }`}
                />
              ))}
            </div>

            {pinMessage && (
              <p
                role="alert"
                className={`mt-4 text-[13px] font-normal ${
                  pinMessage.ok ? "text-[#86EFAC]" : "text-[#FCA5A5]"
                }`}
              >
                {pinMessage.text}
              </p>
            )}
          </div>

          <div className="w-full max-w-md mx-auto">
            <div className="grid grid-cols-3 bg-white dark:bg-[#131C3D] border-t border-x border-[#D1D5DB] dark:border-[#283566]">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={pinSaving}
                  onClick={() => handlePinDigit(digit)}
                  className="h-[68px] flex items-center justify-center text-[22px] font-normal text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] [&:nth-child(3n)]:border-r-0 active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer tabular-nums"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={pinSaving}
                onClick={resetPasscodeFlow}
                className="h-[68px] flex items-center justify-center text-[15px] font-normal text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer"
              >
                {isEn ? "Reset" : "ล้าง"}
              </button>

              <button
                type="button"
                disabled={pinSaving}
                onClick={() => handlePinDigit("0")}
                className="h-[68px] flex items-center justify-center text-[22px] font-normal text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer tabular-nums"
              >
                0
              </button>

              <button
                type="button"
                disabled={pinSaving}
                onClick={handlePinBackspace}
                aria-label={isEn ? "Delete" : "ลบ"}
                className="h-[68px] flex items-center justify-center text-[#1B2A6B] dark:text-white border-b border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer"
              >
                <Delete className="w-6 h-6" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <main className="flex-1 max-w-3xl w-full mx-auto px-5 sm:px-6 pt-3 pb-10">
          {section === "root" && (
            <div className="flex flex-col gap-5">
              <button
                type="button"
                onClick={() => setSection("profile")}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>{isEn ? "Profile" : "โปรไฟล์"}</span>
                <ChevronRight className="w-5 h-5 text-white/60" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={() => setSection("general")}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>{isEn ? "General" : "ทั่วไป"}</span>
                <ChevronRight className="w-5 h-5 text-white/60" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={() => setSection("pwa")}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>PWA</span>
                <ChevronRight className="w-5 h-5 text-white/60" strokeWidth={1.6} />
              </button>
            </div>
          )}

          {section === "profile" && (
            <div className="flex flex-col gap-5">
              <button
                type="button"
                onClick={onToggleProfileLock}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>
                  {hasCareToken
                    ? isEn
                      ? "Lock Caregiver"
                      : "ล็อกโหมดผู้ดูแล"
                    : isEn
                      ? "Caregiver Mode"
                      : "โหมดผู้ดูแล"}
                </span>
                <span className="inline-flex items-center gap-2 text-[14px] font-normal text-white/75">
                  <span>
                    {hasCareToken ? (isEn ? "Caregiver" : "ผู้ดูแล") : activeProfileName}
                  </span>
                  <PadlockIcon unlocked={hasCareToken} className="w-4 h-4 text-[#0066FF]" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetPasscodeFlow();
                  setSection("passcode");
                }}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>{isEn ? "Change Passcode" : "เปลี่ยนรหัสผ่าน"}</span>
                <ChevronRight className="w-5 h-5 text-white/60" strokeWidth={1.6} />
              </button>
            </div>
          )}

          {section === "general" && (
            <div className="space-y-8">
              {/* Language */}
              <div className="space-y-3">
                <p className="text-[14px] font-normal text-white/70">
                  {isEn ? "Language" : "ภาษา"}
                </p>
                <div className="flex flex-col gap-2">
                  {(
                    [
                      { id: "th", label: "ไทย" },
                      { id: "en", label: "English" },
                    ] as const
                  ).map((item) => {
                    const selected = language === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeLanguage(item.id)}
                        className="w-full flex items-center justify-between py-2.5 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
                      >
                        <span>{item.label}</span>
                        {selected && (
                          <Check className="w-5 h-5 text-[#0066FF]" strokeWidth={2} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Appearance */}
              <div className="space-y-3">
                <p className="text-[14px] font-normal text-white/70">
                  {isEn ? "Appearance" : "รูปลักษณ์"}
                </p>
                <div className="flex flex-col gap-2">
                  {(
                    [
                      { id: "light", th: "โหมดสว่าง", en: "Light Mode" },
                      { id: "dark", th: "โหมดมืด", en: "Dark Mode" },
                    ] as const
                  ).map((item) => {
                    const selected = themeMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeThemeMode(item.id)}
                        className="w-full flex items-center justify-between py-2.5 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
                      >
                        <span>{isEn ? item.en : item.th}</span>
                        {selected && (
                          <Check className="w-5 h-5 text-[#0066FF]" strokeWidth={2} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {section === "pwa" && (
            <div className="flex flex-col gap-5">
              <button
                type="button"
                onClick={() => void handleInstall()}
                disabled={isInstalled}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer disabled:opacity-70"
              >
                <span>{isEn ? "Install App" : "ติดตั้งแอป"}</span>
                <span className="text-[14px] font-normal text-[#0066FF]">
                  {isInstalled
                    ? isEn
                      ? "Installed"
                      : "ติดตั้งแล้ว"
                    : isIOS
                      ? "iOS"
                      : isEn
                        ? "Install"
                        : "ติดตั้ง"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleNotificationAction()}
                className="w-full flex items-center justify-between py-2 text-left text-[17px] font-normal text-white hover:opacity-80 transition cursor-pointer"
              >
                <span>
                  {notifStatus === "granted"
                    ? isEn
                      ? "Test SOS Alert"
                      : "ทดสอบแจ้งเตือน SOS"
                    : isEn
                      ? "Enable SOS Alerts"
                      : "เปิดแจ้งเตือน SOS"}
                </span>
                <span className="text-[14px] font-normal text-[#0066FF]">
                  {notifStatus === "granted"
                    ? isEn
                      ? "Enabled"
                      : "เปิดอยู่"
                    : notifStatus === "unsupported"
                      ? isEn
                        ? "Unsupported"
                        : "ไม่รองรับ"
                      : isEn
                        ? "Enable"
                        : "เปิด"}
                </span>
              </button>

              {pwaFeedback && (
                <p className="text-[13px] font-normal text-white/80 pt-1">{pwaFeedback}</p>
              )}
            </div>
          )}
        </main>
      )}

      {/* iOS Add to Home Screen Modal */}
      {showIosModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-5">
          <div className="bg-white dark:bg-[#18234A] text-[#111827] dark:text-white rounded-[24px] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium">
                {isEn ? "Add to Home Screen" : "ติดตั้งบน iPhone / iPad"}
              </h2>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                aria-label={isEn ? "Close" : "ปิด"}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-[14px] font-normal">
              <div className="flex items-center gap-3">
                <Share2 className="w-4 h-4 text-[#0066FF] shrink-0" />
                <span>{isEn ? "1. Tap Share in Safari" : "1. แตะปุ่มแชร์ใน Safari"}</span>
              </div>
              <div className="flex items-center gap-3">
                <PlusSquare className="w-4 h-4 text-[#0066FF] shrink-0" />
                <span>
                  {isEn
                    ? "2. Tap Add to Home Screen"
                    : "2. เลือก เพิ่มไปยังหน้าจอโฮม"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Check className="w-4 h-4 text-[#0066FF] shrink-0" />
                <span>{isEn ? "3. Tap Add" : "3. แตะ เพิ่ม"}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
