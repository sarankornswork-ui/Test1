import React, { useEffect, useRef, useState } from "react";
import type { SpokenLanguage, TranscriptEntry } from "../types/assistant";
import { BottomVoiceComposer } from "./BottomVoiceComposer";

interface HomeConversationSheetProps {
  language: SpokenLanguage;
  status: string;
  isLive: boolean;
  isActive: boolean;
  isThinking: boolean;
  transcript: TranscriptEntry[];
  errorMessage?: string | null;
  onStartSession: () => void;
  onStopSession: () => void;
  onSendText: (text: string) => void;
  onPullDownPasscode?: () => void;
}

const PULL_THRESHOLD = 90;

export const HomeConversationSheet: React.FC<HomeConversationSheetProps> = ({
  language,
  status,
  isLive,
  isActive,
  isThinking,
  transcript,
  errorMessage,
  onStartSession,
  onStopSession,
  onSendText,
  onPullDownPasscode,
}) => {
  const isEn = language === "en";
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const [pullOffset, setPullOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript.length, isThinking]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!onPullDownPasscode) return;
    // Allow pull-down from anywhere on the handle, or from the sheet body when scrolled to top
    const scrollEl = scrollRef.current;
    const isAtTop = !scrollEl || scrollEl.scrollTop <= 2;
    const isHandle = (e.target as HTMLElement).closest("[data-pull-handle]");
    if (!isHandle && !isAtTop) return;
    startYRef.current = e.clientY;
    pullingRef.current = Boolean(isHandle);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const delta = e.clientY - startYRef.current;
    if (delta <= 0) {
      if (pullingRef.current) {
        setPullOffset(0);
      }
      return;
    }
    const scrollEl = scrollRef.current;
    if (!pullingRef.current && scrollEl && scrollEl.scrollTop > 2) {
      startYRef.current = null;
      return;
    }
    if (delta > 8) {
      pullingRef.current = true;
      setIsDragging(true);
      // Soft resistance after threshold
      const damped = delta <= 140 ? delta * 0.72 : 100 + (delta - 140) * 0.25;
      setPullOffset(Math.min(damped, 160));
    }
  };

  const handlePointerEnd = () => {
    if (startYRef.current === null) return;
    const triggered = pullOffset >= PULL_THRESHOLD * 0.72;
    startYRef.current = null;
    pullingRef.current = false;
    setIsDragging(false);
    setPullOffset(0);
    if (triggered && onPullDownPasscode) {
      onPullDownPasscode();
    }
  };

  const statusLabel =
    status === "connecting"
      ? isEn
        ? "Connecting..."
        : "กำลังเชื่อมต่อ..."
      : status === "listening"
        ? isEn
          ? "Listening"
          : "กำลังฟัง"
        : status === "speaking"
          ? isEn
            ? "Speaking"
            : "กำลังพูด"
          : null;

  return (
    <div
      className="flex-1 flex flex-col bg-white dark:bg-[#131C3D] rounded-t-[32px] overflow-hidden max-w-4xl w-full mx-auto touch-pan-y"
      style={{
        transform: pullOffset > 0 ? `translate3d(0, ${pullOffset}px, 0)` : undefined,
        transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {/* Top grab handle (drag down to open Caregiver Passcode) */}
      <div
        data-pull-handle="true"
        className="pt-3 pb-3 flex flex-col items-center shrink-0 cursor-grab active:cursor-grabbing select-none"
      >
        <span className="w-12 h-1 rounded-full bg-[#D1D5DB] dark:bg-[#3A4A80]" />
      </div>

      {/* Scrollable conversation area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-5 py-3 space-y-3"
      >
        {statusLabel && (
          <div className="flex justify-center pb-1">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] dark:bg-[#1E2E63] text-[#0066FF] dark:text-[#60A5FA] text-[12px] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#0066FF] animate-pulse" />
              {statusLabel}
            </span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="px-4 py-2.5 rounded-[14px] bg-[#FEF2F2] dark:bg-[#451A1A] text-[#DC2626] dark:text-[#FCA5A5] text-[13px] font-normal"
          >
            {errorMessage}
          </div>
        )}

        {transcript.map((entry) => {
          const isUser = entry.role === "user";
          return (
            <div
              key={entry.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] px-4 py-2.5 rounded-[18px] text-[15px] font-normal leading-relaxed ${
                  isUser
                    ? "bg-[#0066FF] text-white rounded-br-[6px]"
                    : "bg-[#F3F4F6] dark:bg-[#1E2A54] text-[#111827] dark:text-slate-100 rounded-bl-[6px]"
                }`}
              >
                {entry.text}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex justify-start">
            <div className="px-4 py-2.5 rounded-[18px] bg-[#F3F4F6] dark:bg-[#1E2A54] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0066FF]/60 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-[#0066FF]/60 animate-bounce [animation-delay:120ms]" />
              <span className="w-2 h-2 rounded-full bg-[#0066FF]/60 animate-bounce [animation-delay:240ms]" />
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Fixed bottom composer bar */}
      <BottomVoiceComposer
        language={language}
        isLive={isLive}
        isActive={isActive}
        onStartSession={onStartSession}
        onStopSession={onStopSession}
        onSendText={onSendText}
      />
    </div>
  );
};
