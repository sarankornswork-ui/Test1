import React, { useState } from "react";
import { Delete } from "lucide-react";
import type { SpokenLanguage } from "../types/assistant";

interface CaregiverPasscodeScreenProps {
  language: SpokenLanguage;
  passcodeConfigured: boolean;
  passcodeSource: "env" | "claimed" | "unclaimed";
  onUnlockSuccess: (token: string) => void;
  onBackHome: () => void;
}

const PIN_LENGTH = 6;

export const CaregiverPasscodeScreen: React.FC<CaregiverPasscodeScreenProps> = ({
  language,
  passcodeConfigured,
  passcodeSource,
  onUnlockSuccess,
  onBackHome,
}) => {
  const isEn = language === "en";
  const isClaimMode = !passcodeConfigured && passcodeSource === "unclaimed";

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [step, setStep] = useState<"enter" | "confirm">("enter");
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const submitPasscode = async (code: string) => {
    setSubmitting(true);
    setErrorText(null);
    try {
      const endpoint = isClaimMode ? "/api/care/auth/claim" : "/api/care/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ passcode: code }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setErrorText(
          isEn ? "Invalid passcode" : data.error || "รหัสผ่านไม่ถูกต้อง"
        );
        setPin("");
        setConfirmPin("");
        setStep("enter");
        return;
      }
      setPin("");
      setConfirmPin("");
      onUnlockSuccess(data.token);
    } catch {
      setErrorText(isEn ? "Connection error" : "เชื่อมต่อไม่สำเร็จ");
      setPin("");
    } finally {
      setSubmitting(false);
    }
  };

  const activeValue = isClaimMode && step === "confirm" ? confirmPin : pin;

  const handleDigit = (digit: string) => {
    if (submitting || activeValue.length >= PIN_LENGTH) return;
    setErrorText(null);
    const next = activeValue + digit;

    if (isClaimMode) {
      if (step === "enter") {
        setPin(next);
        if (next.length === PIN_LENGTH) {
          setStep("confirm");
        }
      } else {
        setConfirmPin(next);
        if (next.length === PIN_LENGTH) {
          if (next === pin) {
            void submitPasscode(next);
          } else {
            setErrorText(isEn ? "Passcodes do not match" : "รหัสผ่านไม่ตรงกัน");
            setPin("");
            setConfirmPin("");
            setStep("enter");
          }
        }
      }
      return;
    }

    setPin(next);
    if (next.length === PIN_LENGTH) {
      void submitPasscode(next);
    }
  };

  const handleBackspace = () => {
    if (submitting) return;
    setErrorText(null);
    if (isClaimMode && step === "confirm") {
      setConfirmPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => prev.slice(0, -1));
    }
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="flex-1 flex flex-col justify-between bg-[#1B2A6B] dark:bg-[#0C1229]">
      {/* Center prompt + 6 blue dots */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <p className="text-[15px] font-normal text-white/90">
          {isClaimMode
            ? step === "confirm"
              ? isEn
                ? "Confirm passcode"
                : "ยืนยันรหัสผ่าน"
              : isEn
                ? "Set passcode"
                : "ตั้งรหัสผ่าน"
            : isEn
              ? "Enter passcode"
              : "ระบุรหัสผ่าน"}
        </p>
        <h2 className="text-[25px] font-medium text-white tracking-tight mt-0.5">
          {isEn ? "For Caregiver" : "สำหรับผู้ดูแล"}
        </h2>

        <div className="flex items-center gap-4 mt-6" aria-label="PIN progress">
          {Array.from({ length: PIN_LENGTH }).map((_, i) => {
            const filled = i < activeValue.length;
            return (
              <span
                key={i}
                className={`w-3.5 h-3.5 rounded-full transition-transform duration-150 ${
                  filled
                    ? "bg-white scale-110"
                    : "bg-[#0066FF]"
                }`}
              />
            );
          })}
        </div>

        {errorText && (
          <p role="alert" className="mt-4 text-[13px] font-normal text-[#FCA5A5]">
            {errorText}
          </p>
        )}
      </div>

      {/* White numeric keypad */}
      <div className="w-full max-w-md mx-auto">
        <div className="grid grid-cols-3 bg-white dark:bg-[#131C3D] border-t border-x border-[#D1D5DB] dark:border-[#283566]">
          {keys.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={submitting}
              onClick={() => handleDigit(digit)}
              className="h-[68px] flex items-center justify-center text-[22px] font-normal text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] [&:nth-child(3n)]:border-r-0 active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer tabular-nums"
            >
              {digit}
            </button>
          ))}

          {/* Bottom row: ลืมรหัสผ่าน | 0 | backspace */}
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setErrorText(
                passcodeSource === "env"
                  ? isEn
                    ? "Managed by CAREGIVER_PASSCODE"
                    : "ใช้รหัสจาก CAREGIVER_PASSCODE"
                  : isEn
                    ? "Contact admin to reset"
                    : "ติดต่อผู้ดูแลเพื่อรีเซ็ต"
              );
            }}
            className="h-[68px] flex items-center justify-center text-[15px] font-medium text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer"
          >
            {isEn ? "Forgot?" : "ลืมรหัสผ่าน"}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDigit("0")}
            className="h-[68px] flex items-center justify-center text-[22px] font-normal text-[#1B2A6B] dark:text-white border-b border-r border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer tabular-nums"
          >
            0
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleBackspace}
            aria-label={isEn ? "Delete" : "ลบ"}
            className="h-[68px] flex items-center justify-center text-[#1B2A6B] dark:text-white border-b border-[#D1D5DB] dark:border-[#283566] active:bg-[#F3F4F6] dark:active:bg-[#1E2A54] transition-colors cursor-pointer"
          >
            <Delete className="w-6 h-6" strokeWidth={1.5} />
          </button>
        </div>

        {/* Bottom rounded-top return bar */}
        <div className="pt-4 bg-[#1B2A6B] dark:bg-[#0C1229]">
          <button
            type="button"
            onClick={onBackHome}
            className="w-full h-[64px] pb-safe bg-white dark:bg-[#131C3D] rounded-t-[28px] text-[16px] font-medium text-[#0066FF] dark:text-[#3B8BFF] hover:opacity-95 active:opacity-90 transition cursor-pointer"
          >
            {isEn ? "Back to Home" : "กลับสู่หน้าหลัก"}
          </button>
        </div>
      </div>
    </div>
  );
};
