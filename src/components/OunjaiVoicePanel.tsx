import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  HelpCircle,
  Home,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  SearchCheck,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  Users,
  Volume2,
} from "lucide-react";
import {
  SAMPLE_PROMPTS_BY_LANGUAGE,
  type AiPersonalityPreset,
  type CarePublicSummary,
  type CaregiverAlert,
  type FactCheckRecord,
  type FactCheckVerdict,
  type HybridCompanionState,
  type SessionStatus,
  type SpokenLanguage,
  type TimeOfDayContextInfo,
  type TranscriptEntry,
} from "../types/assistant";

interface OunjaiVoicePanelProps {
  language: SpokenLanguage;
  onChangeLanguage: (lang: SpokenLanguage) => void;
  publicSummary: CarePublicSummary | null;
  hybridState?: HybridCompanionState | null;
  status: SessionStatus;
  isThinking: boolean;
  errorMessage: string | null;
  fallbackNotice: string | null;
  micWarning: string | null;
  isMuted: boolean;
  isHardwarePaused: boolean;
  echoSafeMode?: boolean;
  isEchoLocked?: boolean;
  espSpeakerPlaying?: boolean;
  esp32StartPrompt?: boolean;
  hasMic: boolean;
  elapsedSeconds: number;
  transcript: TranscriptEntry[];
  onStartSession: () => void;
  onStopSession: () => void;
  onToggleMute: () => void;
  onToggleEchoSafe?: (enabled: boolean) => void;
  onToggleHardwarePause?: (paused: boolean) => void;
  onSendText: (text: string) => void;
  onSparkTopic?: () => void;
  onClearTranscript: () => void;
  allArchivedEntries?: TranscriptEntry[];
  homeClearedAt?: number;
  totalArchivedMessages?: number;
  onRestoreTranscript?: () => void;
  onDismissFallbackNotice: () => void;
  onOpenHistory?: () => void;
  onOpenRoutines?: () => void;
  onOpenDevices?: () => void;
  onSwitchProfile?: (profileId: string) => void;
  switchingProfile?: boolean;
  onOpenManageProfiles?: () => void;
  onFactCheckAlert?: (alert: CaregiverAlert | null) => void;
}

function getPersonalityLabel(preset: AiPersonalityPreset | undefined, isThai: boolean): string {
  switch (preset) {
    case "cheerful_humorous":
      return isThai ? "ร่าเริง อารมณ์ดี" : "Cheerful & Witty";
    case "calm_storyteller":
      return isThai ? "สุขุม นักเล่าเรื่อง" : "Calm Storyteller";
    case "energetic_coach":
      return isThai ? "กระฉับกระเฉง ชวนขยับ" : "Energetic Coach";
    case "custom":
      return isThai ? "บุคลิกกำหนดเอง" : "Custom Persona";
    case "warm_gentle":
    default:
      return isThai ? "อบอุ่น อ่อนโยน" : "Warm & Gentle";
  }
}

const FACT_CHECK_EXAMPLES: Record<
  SpokenLanguage,
  Array<{ label: string; category: string; claim: string }>
> = {
  th: [
    {
      label: "ข่าวลือรักษาโรค",
      category: "health_claim",
      claim: "แชร์ต่อในไลน์ว่า ดื่มน้ำมะนาวอุ่นผสมเบกกิ้งโซดาตอนเช้า รักษามะเร็งได้หายขาด 100%",
    },
    {
      label: "ลิงก์แจกเงิน/SMS",
      category: "scam_or_link",
      claim:
        "ได้รับ SMS บอกว่าได้สิทธิเงินดิจิทัลผู้สูงอายุ 10,000 บาท ให้กดลิงก์กรอกเลขบัตรประชาชนกับรหัส OTP เพื่อรับเงินทันที",
    },
    {
      label: "ข่าวเตือนภัย/พยากรณ์",
      category: "news_rumor",
      claim: "กรมอุตุนิยมวิทยาเตือนพายุฤดูร้อนและฝนฟ้าคะนองช่วงนี้ จริงหรือไม่ควรเตรียมตัวยังไง",
    },
  ],
  en: [
    {
      label: "Health Rumor",
      category: "health_claim",
      claim: "A forwarded message claims drinking warm lemon water with baking soda cures cancer 100%.",
    },
    {
      label: "Suspicious SMS",
      category: "scam_or_link",
      claim:
        "An SMS claims I won a government senior cash bonus and asks me to tap a link and share my national ID and OTP.",
    },
    {
      label: "Weather & News",
      category: "news_rumor",
      claim: "Is drinking 8 glasses of plain water daily recommended for healthy older adults?",
    },
  ],
};

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getVerdictVisual(verdict: FactCheckVerdict) {
  switch (verdict) {
    case "verified_true":
      return {
        boxClass: "bg-emerald-50 border-emerald-200 text-emerald-950",
        labelClass: "text-emerald-800",
        Icon: CheckCircle2,
      };
    case "misleading_or_partial":
      return {
        boxClass: "bg-amber-50 border-amber-200 text-amber-950",
        labelClass: "text-amber-800",
        Icon: AlertTriangle,
      };
    case "false_or_fake_news":
      return {
        boxClass: "bg-rose-50 border-rose-200 text-rose-950",
        labelClass: "text-rose-800",
        Icon: ShieldAlert,
      };
    case "scam_alert":
      return {
        boxClass: "bg-red-50 border-red-300 text-red-950",
        labelClass: "text-red-800",
        Icon: ShieldAlert,
      };
    default:
      return {
        boxClass: "bg-slate-50 border-[#E5E5E2] text-slate-900",
        labelClass: "text-slate-700",
        Icon: HelpCircle,
      };
  }
}

export function OunjaiVoicePanel({
  language,
  onChangeLanguage,
  publicSummary,
  hybridState,
  status,
  isThinking,
  errorMessage,
  fallbackNotice,
  micWarning,
  isMuted,
  isHardwarePaused,
  echoSafeMode = true,
  isEchoLocked = false,
  espSpeakerPlaying = false,
  esp32StartPrompt,
  hasMic,
  elapsedSeconds,
  transcript,
  onStartSession,
  onStopSession,
  onToggleMute,
  onToggleEchoSafe,
  onToggleHardwarePause,
  onSendText,
  onSparkTopic,
  onClearTranscript,
  allArchivedEntries,
  homeClearedAt = 0,
  totalArchivedMessages = 0,
  onRestoreTranscript,
  onDismissFallbackNotice,
  onOpenHistory,
  onOpenRoutines,
  onOpenDevices,
  onSwitchProfile,
  switchingProfile = false,
  onOpenManageProfiles,
  onFactCheckAlert,
}: OunjaiVoicePanelProps) {
  const isThai = language === "th";
  const [draft, setDraft] = useState("");
  const [timeContext, setTimeContext] = useState<TimeOfDayContextInfo | null>(null);
  const [rightMode, setRightMode] = useState<"chat" | "factcheck">("chat");
  const [selectedDay, setSelectedDay] = useState<string>("live");

  // AI Fact-Checker & Detection state
  const [claimInput, setClaimInput] = useState("");
  const [checkingFact, setCheckingFact] = useState(false);
  const [factError, setFactError] = useState<string | null>(null);
  const [activeFactResult, setActiveFactResult] = useState<FactCheckRecord | null>(null);
  const [sessionFactChecks, setSessionFactChecks] = useState<FactCheckRecord[]>([]);
  const [readingId, setReadingId] = useState<string | null>(null);

  const ttsCtxRef = useRef<AudioContext | null>(null);
  const ttsSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Emergency SOS Hold Button (hold 3s strictly = Emergency Siren) with verified delivery receipt
  const [sosHoldMs, setSosHoldMs] = useState(0);
  const [sosReceipt, setSosReceipt] = useState<
    | { phase: "idle" }
    | { phase: "sending" }
    | {
        phase: "sent";
        alertId: string;
        deliveredAt: number;
        latencyMs?: number;
        activeCaregiverClients: number;
      }
    | { phase: "acknowledged"; alertId: string; acknowledgedAt: number }
    | { phase: "error"; message: string }
  >({ phase: "idle" });
  const sosHoldIntervalRef = useRef<number | null>(null);
  const sosHoldStartRef = useRef<number>(0);
  const sosFiredRef = useRef(false);

  // Scheduled spoken reminders state (due now within [-5, +60] min in Bangkok time)
  type DueRoutinePayload = {
    id: string;
    time: string;
    category: string;
    title: string;
    details?: string;
    minutesDiff?: number;
  };
  const [dueRoutines, setDueRoutines] = useState<DueRoutinePayload[]>([]);
  const [duePatientName, setDuePatientName] = useState<string>("");
  const [checkingRoutineId, setCheckingRoutineId] = useState<string | null>(null);
  const [routineDoneFeedback, setRoutineDoneFeedback] = useState<string | null>(null);
  const [autoSpeakDue, setAutoSpeakDue] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("nolancane_auto_speak_due_v1") === "1";
    } catch {
      return false;
    }
  });
  const spokenDueIdsRef = useRef<Set<string>>(new Set());
  const dueFeedbackTimerRef = useRef<number | null>(null);

  const activeProfileId = publicSummary?.activeProfileId || "profile-primary";
  useEffect(() => {
    setActiveFactResult(null);
    setSessionFactChecks([]);
    setFactError(null);
    setSosReceipt({ phase: "idle" });
    spokenDueIdsRef.current.clear();
  }, [activeProfileId]);

  useEffect(() => {
    const onSosAck = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ alertId?: string; acknowledgedAt?: number }>
      ).detail;
      if (!detail?.alertId) return;
      setSosReceipt((prev) => {
        if (prev.phase === "sent" && prev.alertId === detail.alertId) {
          return {
            phase: "acknowledged",
            alertId: detail.alertId,
            acknowledgedAt: detail.acknowledgedAt || Date.now(),
          };
        }
        return prev;
      });
    };
    const onSosTriggered = (ev: Event) => {
      const detail = (ev as CustomEvent<{ alert?: CaregiverAlert }>).detail;
      const alert = detail?.alert;
      if (!alert?.id) return;
      setSosReceipt((prev) => {
        if (prev.phase === "sent" && prev.alertId === alert.id) return prev;
        return {
          phase: "sent",
          alertId: alert.id,
          deliveredAt: alert.timestamp || Date.now(),
          activeCaregiverClients: 0,
        };
      });
    };
    window.addEventListener("ounjai:sos-triggered", onSosTriggered);
    window.addEventListener("ounjai:sos-acknowledged", onSosAck);
    return () => {
      window.removeEventListener("ounjai:sos-triggered", onSosTriggered);
      window.removeEventListener("ounjai:sos-acknowledged", onSosAck);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadPersistedFactChecks = () => {
      void fetch("/api/care/home-factchecks?limit=200")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { ok?: boolean; records?: FactCheckRecord[] } | null) => {
          if (cancelled || !data?.ok || !Array.isArray(data.records)) return;
          setSessionFactChecks((prev) => {
            const map = new Map<string, FactCheckRecord>();
            for (const item of data.records!) {
              if (item && item.id) map.set(item.id, item);
            }
            for (const item of prev) {
              if (item && item.id) map.set(item.id, item);
            }
            return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
          });
        })
        .catch(() => {});
    };

    loadPersistedFactChecks();

    const onFactCheckLive = (evt: Event) => {
      const custom = evt as CustomEvent<FactCheckRecord | null>;
      const rec = custom.detail;
      if (rec && rec.id) {
        setSessionFactChecks((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
      } else {
        loadPersistedFactChecks();
      }
    };
    window.addEventListener("ounjai:factcheck-updated", onFactCheckLive);
    window.addEventListener("focus", loadPersistedFactChecks);
    return () => {
      cancelled = true;
      window.removeEventListener("ounjai:factcheck-updated", onFactCheckLive);
      window.removeEventListener("focus", loadPersistedFactChecks);
    };
  }, [activeProfileId]);

  const getBangkokDayKey = (ts: number) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(ts));

  const todayIso = getBangkokDayKey(Date.now());
  const yesterdayIso = getBangkokDayKey(Date.now() - 24 * 60 * 60 * 1000);

  const archivePool = useMemo(() => {
    const map = new Map<string, TranscriptEntry>();
    for (const item of allArchivedEntries || []) {
      if (item && item.id) map.set(item.id, item);
    }
    for (const item of transcript) {
      if (item && item.id) map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
  }, [allArchivedEntries, transcript]);

  const availableArchiveDays = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of archivePool) {
      const k = getBangkokDayKey(item.timestamp);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    for (const fc of sessionFactChecks) {
      const k = fc.date || getBangkokDayKey(fc.timestamp);
      if (!counts.has(k)) counts.set(k, 0);
    }
    return Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [archivePool, sessionFactChecks]);

  const visibleTranscript = useMemo(() => {
    if (selectedDay === "live") return transcript;
    if (selectedDay === "all") return archivePool;
    return archivePool.filter((entry) => getBangkokDayKey(entry.timestamp) === selectedDay);
  }, [selectedDay, transcript, archivePool]);

  const visibleFactChecks = useMemo(() => {
    if (selectedDay === "live" || selectedDay === "all") return sessionFactChecks;
    return sessionFactChecks.filter(
      (fc) => (fc.date || getBangkokDayKey(fc.timestamp)) === selectedDay
    );
  }, [selectedDay, sessionFactChecks]);

  useEffect(() => {
    if (selectedDay === "live") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [transcript, selectedDay]);

  const esp32MicOnlineCount = hybridState?.esp32MicOnlineCount ?? 0;
  const hasHardwareMic = esp32MicOnlineCount > 0;
  const hardwareConversationActive = Boolean(hybridState?.conversationActive);
  const isActive =
    status === "connecting" ||
    status === "listening" ||
    status === "speaking" ||
    (hasHardwareMic && hardwareConversationActive);
  const isLive =
    status === "listening" ||
    status === "speaking" ||
    (hasHardwareMic && hardwareConversationActive);

  const triggerSos3Sec = () => {
    setSosReceipt({ phase: "sending" });
    void fetch("/api/care/sos-trigger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "web" }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          ok?: boolean;
          alert?: CaregiverAlert;
          deliveredAt?: number;
          latencyMs?: number;
          activeCaregiverClients?: number;
        };
      })
      .then((data) => {
        if (data?.alert) {
          if (onFactCheckAlert) {
            onFactCheckAlert(data.alert);
          }
          setSosReceipt({
            phase: "sent",
            alertId: data.alert.id,
            deliveredAt: data.deliveredAt || Date.now(),
            latencyMs: data.latencyMs || 1,
            activeCaregiverClients: data.activeCaregiverClients || 0,
          });
        } else {
          throw new Error("missing_alert");
        }
      })
      .catch(() => {
        setSosReceipt({
          phase: "error",
          message: isThai
            ? "ส่งสัญญาณไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วกดลองใหม่"
            : "Could not reach server. Please check connection and retry.",
        });
      });
  };

  const cancelSosHold = () => {
    if (sosHoldIntervalRef.current !== null) {
      window.clearInterval(sosHoldIntervalRef.current);
      sosHoldIntervalRef.current = null;
    }
    sosHoldStartRef.current = 0;
    sosFiredRef.current = false;
    setSosHoldMs(0);
  };

  useEffect(() => {
    const onWindowAbort = () => cancelSosHold();
    window.addEventListener("blur", onWindowAbort);
    window.addEventListener("pointerup", onWindowAbort);
    window.addEventListener("pointercancel", onWindowAbort);
    return () => {
      window.removeEventListener("blur", onWindowAbort);
      window.removeEventListener("pointerup", onWindowAbort);
      window.removeEventListener("pointercancel", onWindowAbort);
      cancelSosHold();
    };
  }, []);

  const handleSosBtnDown = () => {
    cancelSosHold();
    sosHoldStartRef.current = Date.now();
    setSosHoldMs(1);
    sosHoldIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - sosHoldStartRef.current;
      setSosHoldMs(Math.min(3000, elapsed));
      if (elapsed >= 3000 && !sosFiredRef.current) {
        sosFiredRef.current = true;
        if (sosHoldIntervalRef.current !== null) {
          window.clearInterval(sosHoldIntervalRef.current);
          sosHoldIntervalRef.current = null;
        }
        sosHoldStartRef.current = 0;
        setSosHoldMs(0);
        triggerSos3Sec();
      }
    }, 50);
  };

  const handleSosBtnUp = () => {
    cancelSosHold();
  };

  useEffect(() => {
    let cancelled = false;
    const fetchTimeCtx = async () => {
      try {
        const res = await fetch("/api/care/time-context");
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; context?: TimeOfDayContextInfo };
        if (!cancelled && data.context) {
          setTimeContext(data.context);
        }
      } catch {
        // ignore network error
      }
    };
    void fetchTimeCtx();
    const interval = setInterval(fetchTimeCtx, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const stopReadAloud = () => {
    if (ttsSourceRef.current) {
      try {
        ttsSourceRef.current.stop();
        ttsSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      ttsSourceRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setReadingId(null);
  };

  useEffect(() => {
    return () => {
      stopReadAloud();
      if (ttsCtxRef.current) {
        ttsCtxRef.current.close().catch(() => {});
        ttsCtxRef.current = null;
      }
    };
  }, []);

  const playFactCheckAudio = async (rec: FactCheckRecord) => {
    if (readingId === rec.id) {
      stopReadAloud();
      return;
    }
    stopReadAloud();
    setReadingId(rec.id);

    const spokenText =
      rec.language === "en"
        ? `${rec.verdictLabelEn}. ${rec.simpleSummaryForElder} ${rec.detailedReasoning} ${rec.elderSafetyAdvice}`
        : `${rec.verdictLabelTh}ครับ ${rec.simpleSummaryForElder} ${rec.detailedReasoning} ${rec.elderSafetyAdvice}`;

    const speakFallback = () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setReadingId(null);
        return;
      }
      try {
        const u = new SpeechSynthesisUtterance(spokenText);
        u.lang = rec.language === "en" ? "en-US" : "th-TH";
        u.rate = 0.9;
        u.onend = () => setReadingId(null);
        u.onerror = () => setReadingId(null);
        window.speechSynthesis.speak(u);
      } catch {
        setReadingId(null);
      }
    };

    try {
      const res = await fetch("/api/care/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ text: spokenText, language: rec.language }),
      });
      if (!res.ok) {
        speakFallback();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; audioBase64?: string };
      if (!data.audioBase64) {
        speakFallback();
        return;
      }

      const bin = window.atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

      if (!ttsCtxRef.current || ttsCtxRef.current.state === "closed") {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ttsCtxRef.current = new AudioCtx();
      }
      const ctx = ttsCtxRef.current;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(ctx.destination);
      ttsSourceRef.current = src;
      src.onended = () => {
        ttsSourceRef.current = null;
        setReadingId(null);
      };
      src.start();
    } catch {
      speakFallback();
    }
  };

  const toggleAutoSpeakDue = () => {
    setAutoSpeakDue((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("nolancane_auto_speak_due_v1", next ? "1" : "0");
      } catch {
        // ignore storage failure
      }
      return next;
    });
  };

  const buildDueRoutineSpokenText = (item: {
    time: string;
    category: string;
    title: string;
    details?: string;
  }) => {
    const targetName = (duePatientName || patientName || (isThai ? "คุณตาคุณยาย" : "friend")).trim();
    const detailText = item.details?.trim() ? ` ${item.details.trim()}` : "";
    if (!isThai) {
      return `Gentle reminder for ${targetName}. Step 1: It is ${item.time}, time for ${item.title}. Step 2:${detailText || " Please take a calm moment to do this safely."} Step 3: Tap Done on the screen when you finish.`;
    }
    const actionWord = item.category === "medication" ? "ทานยา" : "ทำกิจวัตร";
    return `เตือนเวลาดูแลสุขภาพของคุณ${targetName}ค่ะ ขั้นที่ 1 ตอนนี้เวลา ${item.time} น. ถึงเวลา${actionWord} ${item.title} ขั้นที่ 2${detailText || " ค่อยๆ ทำตามสบายอย่างปลอดภัยนะคะ"} ขั้นที่ 3 เมื่อเรียบร้อยแล้วกดปุ่มทำแล้วหรือทานแล้วบนหน้าจอได้เลยค่ะ`;
  };

  const playDueRoutineAudio = async (item: {
    id: string;
    time: string;
    category: string;
    title: string;
    details?: string;
  }) => {
    const playKey = `due-${item.id}`;
    if (readingId === playKey) {
      stopReadAloud();
      return;
    }
    stopReadAloud();
    setReadingId(playKey);
    const spokenText = buildDueRoutineSpokenText(item);

    const speakFallback = () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setReadingId(null);
        return;
      }
      try {
        const u = new SpeechSynthesisUtterance(spokenText);
        u.lang = isThai ? "th-TH" : "en-US";
        u.rate = 0.88;
        u.onend = () => setReadingId(null);
        u.onerror = () => setReadingId(null);
        window.speechSynthesis.speak(u);
      } catch {
        setReadingId(null);
      }
    };

    try {
      const res = await fetch("/api/care/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ text: spokenText, language: isThai ? "th" : "en" }),
      });
      if (!res.ok) {
        speakFallback();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; audioBase64?: string };
      if (!data.audioBase64) {
        speakFallback();
        return;
      }
      const bin = window.atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      if (!ttsCtxRef.current || ttsCtxRef.current.state === "closed") {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ttsCtxRef.current = new AudioCtx();
      }
      const ctx = ttsCtxRef.current;
      if (ctx.state === "suspended") await ctx.resume();
      const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(ctx.destination);
      ttsSourceRef.current = src;
      src.onended = () => {
        ttsSourceRef.current = null;
        setReadingId(null);
      };
      src.start();
    } catch {
      speakFallback();
    }
  };

  useEffect(() => {
    let cancelled = false;
    const loadDueRoutines = () => {
      void fetch("/api/care/due-routines")
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: {
              ok?: boolean;
              patientDisplayName?: string;
              due?: DueRoutinePayload[];
            } | null
          ) => {
            if (cancelled || !data?.ok || !Array.isArray(data.due)) return;
            setDueRoutines(data.due);
            if (data.patientDisplayName) setDuePatientName(data.patientDisplayName);
          }
        )
        .catch(() => {
          // ignore transient poll failures
        });
    };
    loadDueRoutines();
    const timer = window.setInterval(loadDueRoutines, 30000);
    const onUpdated = () => loadDueRoutines();
    window.addEventListener("ounjai:routine-updated", onUpdated);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("ounjai:routine-updated", onUpdated);
    };
  }, [activeProfileId]);

  useEffect(() => {
    if (!autoSpeakDue || status !== "idle" || dueRoutines.length === 0) return;
    const nextUnspoken = dueRoutines.find((r) => !spokenDueIdsRef.current.has(r.id));
    if (!nextUnspoken) return;
    spokenDueIdsRef.current.add(nextUnspoken.id);
    void playDueRoutineAudio(nextUnspoken);
  }, [autoSpeakDue, dueRoutines, status]);

  useEffect(() => {
    return () => {
      if (dueFeedbackTimerRef.current !== null) {
        window.clearTimeout(dueFeedbackTimerRef.current);
      }
    };
  }, []);

  const handleCompleteDueRoutine = async (item: DueRoutinePayload) => {
    if (checkingRoutineId) return;
    setCheckingRoutineId(item.id);
    if (readingId === `due-${item.id}`) {
      stopReadAloud();
    }
    try {
      const res = await fetch(
        `/api/care/routines/${encodeURIComponent(item.id)}/elder-checkin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({}),
        }
      );
      if (res.ok) {
        setDueRoutines((prev) => prev.filter((r) => r.id !== item.id));
        const label = item.category === "medication"
          ? isThai ? `บันทึกว่าทาน "${item.title}" เรียบร้อยแล้ว` : `Marked "${item.title}" taken`
          : isThai ? `บันทึกว่าทำ "${item.title}" เรียบร้อยแล้ว` : `Marked "${item.title}" done`;
        setRoutineDoneFeedback(label);
        if (dueFeedbackTimerRef.current !== null) {
          window.clearTimeout(dueFeedbackTimerRef.current);
        }
        dueFeedbackTimerRef.current = window.setTimeout(() => {
          setRoutineDoneFeedback(null);
        }, 5000);
      }
    } finally {
      setCheckingRoutineId(null);
    }
  };

  const runFactCheck = async (claimOverride?: string, suspectedCategory?: string) => {
    const targetClaim = (claimOverride ?? claimInput).trim();
    if (!targetClaim) return;
    setCheckingFact(true);
    setFactError(null);
    stopReadAloud();
    try {
      const res = await fetch("/api/care/fact-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          claim: targetClaim,
          language,
          ...(suspectedCategory ? { suspectedCategory } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        record?: FactCheckRecord;
        alertTriggered?: CaregiverAlert | null;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        setFactError(
          data.error ||
            (isThai
              ? "ไม่สามารถตรวจสอบข่าวในขณะนี้ได้ กรุณาลองใหม่อีกครั้ง"
              : "Could not complete verification right now.")
        );
        return;
      }
      setActiveFactResult(data.record);
      setSessionFactChecks((prev) => [
        data.record!,
        ...prev.filter((r) => r.id !== data.record!.id),
      ]);
      if (onFactCheckAlert) {
        onFactCheckAlert(data.alertTriggered || null);
      }
    } catch {
      setFactError(
        isThai
          ? "ไม่สามารถเชื่อมต่อระบบตรวจสอบข่าวได้ กรุณาลองใหม่อีกครั้ง"
          : "Network error while checking this claim."
      );
    } finally {
      setCheckingFact(false);
    }
  };

  const basePrompts = SAMPLE_PROMPTS_BY_LANGUAGE[language];
  const situationalSparks = timeContext
    ? isThai
      ? timeContext.suggestedSparksTh
      : timeContext.suggestedSparksEn
    : [];
  const prompts = [...situationalSparks, ...basePrompts].slice(0, 3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !isLive) return;
    onSendText(draft);
    setDraft("");
  };

  const esp32OnlineCount = hybridState?.esp32OnlineCount ?? publicSummary?.esp32OnlineCount ?? 0;
  const connectedDevices = hybridState?.connectedDevices ?? [];
  const isAiPlaybackActive = status === "speaking" || espSpeakerPlaying || isEchoLocked;
  const patientName = publicSummary?.patientLabel || (isThai ? "คุณยาย" : "Elder");
  const activeAiRoleLabel =
    publicSummary?.activeAiRoleLabel || (isThai ? "น้องอุ่นใจ" : "Ounjai");
  const activePersonaLabel = getPersonalityLabel(publicSummary?.activePersonalityPreset, isThai);
  const publicProfiles = publicSummary?.publicProfiles ?? [];

  const activeMicDevice = connectedDevices.find((d) => d.hasMic);
  const activeMicBoardLabel =
    activeMicDevice?.boardModel === "esp32-c6"
      ? "ESP32-C6"
      : activeMicDevice?.boardModel === "esp32-s3"
        ? "ESP32-S3"
        : "ESP32-C6";

  const statusText =
    status === "connecting"
      ? isThai
        ? `กำลังเชื่อมต่อ ${activeAiRoleLabel}...`
        : `Connecting to ${activeAiRoleLabel}...`
      : isActive && isHardwarePaused
        ? isThai
          ? "พักคุยชั่วคราว (แตะเริ่มคุยต่อได้ทันที)"
          : "Paused (tap to resume)"
        : isAiPlaybackActive
          ? echoSafeMode
            ? isThai
              ? `${activeAiRoleLabel} กำลังพูด · พักไมค์กันเสียงสะท้อน`
              : `${activeAiRoleLabel} speaking · Mic paused`
            : isThai
              ? `${activeAiRoleLabel} กำลังพูด`
              : `${activeAiRoleLabel} is speaking`
          : isLive
            ? isMuted && !hasHardwareMic
              ? isThai
                ? "ปิดไมค์อยู่ (พิมพ์ข้อความได้)"
                : "Mic muted (typing enabled)"
              : hasHardwareMic
                ? isThai
                  ? `กำลังฟังผ่านไมค์ (${activeMicBoardLabel})`
                  : `Listening via ${activeMicBoardLabel}`
                : isThai
                  ? "กำลังฟังผ่านไมค์ (INMP441 / เว็บสำรอง)"
                  : "Listening via mic (INMP441 / web fallback)"
            : status === "error"
              ? isThai
                ? "การเชื่อมต่อขัดข้อง ลองแตะเริ่มใหม่"
                : "Connection issue"
              : esp32StartPrompt && !hasHardwareMic
                ? isThai
                  ? "ปุ่ม ESP32 กดเริ่มแล้ว — แตะเพื่อเปิดไมค์มือถือ"
                  : "ESP32 button pressed — tap to open mic"
                : hasHardwareMic
                  ? isThai
                    ? `พร้อมคุยกับ ${activeAiRoleLabel} (${activeMicBoardLabel})`
                    : `${activeMicBoardLabel} ready for ${activeAiRoleLabel}`
                  : isThai
                    ? `${activeAiRoleLabel} พร้อมคุยแล้ว (${activePersonaLabel})`
                    : `${activeAiRoleLabel} ready (${activePersonaLabel})`;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Smart Home Scene Header & Language Switch */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <Home className="w-3.5 h-3.5 text-[#132053] shrink-0" aria-hidden="true" />
            <span className="font-semibold">{isThai ? "ห้องสนทนาเสียง" : "Voice Studio"}</span>
            {timeContext && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  <span>{timeContext.timeString} น.</span>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-[#132053] font-bold">
              {activeAiRoleLabel} ({activePersonaLabel})
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight truncate">
            {isThai ? `บ้านของ${patientName}` : `${patientName}'s Home`}
          </h1>
        </div>

        <div className="inline-flex items-center p-1 bg-white border border-[#E5E5E2] rounded-[8px] shrink-0">
          <button
            type="button"
            onClick={() => onChangeLanguage("th")}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              language === "th"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ภาษาไทย
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage("en")}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              language === "en"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            English
          </button>
        </div>
      </section>

      {/* Scheduled Spoken Reminder Banner (3-step plain language + 1-tap Done) */}
      {(dueRoutines.length > 0 || routineDoneFeedback) && (
        <section
          aria-live="polite"
          className="rounded-[8px] border border-amber-200 bg-amber-50/90 px-4 py-3.5 sm:px-5 sm:py-4 space-y-3"
        >
          {routineDoneFeedback && dueRoutines.length === 0 ? (
            <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{routineDoneFeedback}</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-950 font-semibold text-sm sm:text-base">
                  <CalendarCheck2 className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    {isThai
                      ? `ถึงเวลาดูแลตัวเองแล้ว (${dueRoutines.length} รายการ)`
                      : `Gentle Reminder (${dueRoutines.length} due now)`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleAutoSpeakDue}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    autoSpeakDue
                      ? "bg-amber-700 border-amber-700 text-white"
                      : "bg-white border-amber-300 text-amber-900 hover:bg-amber-100/70"
                  }`}
                >
                  {autoSpeakDue ? (
                    <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {autoSpeakDue
                      ? isThai
                        ? "เปิดอ่านเตือนอัตโนมัติ"
                        : "Auto-speak ON"
                      : isThai
                        ? "เปิดอ่านเตือนอัตโนมัติ (ปิด)"
                        : "Auto-speak OFF"}
                  </span>
                </button>
              </div>
              {routineDoneFeedback && (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>{routineDoneFeedback}</span>
                </div>
              )}
              <div className="space-y-2.5">
                {dueRoutines.map((item) => {
                  const isPlayingThis = readingId === `due-${item.id}`;
                  const isMed = item.category === "medication";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white border border-amber-200/90 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm sm:text-base font-semibold text-slate-900">
                          <span className="tabular-nums text-amber-800">
                            {item.time} {isThai ? "น." : ""}
                          </span>
                          <span>{item.title}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {isThai
                            ? `1) ${isMed ? "เตรียมยาและน้ำอุ่น" : "เตรียมตัวตามสบาย"} · 2) ${item.details?.trim() || "ค่อยๆ ทำอย่างปลอดภัย"} · 3) เสร็จแล้วกดปุ่มสีเขียวด้านขวา`
                            : `1) ${isMed ? "Get your medicine & water" : "Get ready comfortably"} · 2) ${item.details?.trim() || "Take your time safely"} · 3) Tap Done when finished`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void playDueRoutineAudio(item)}
                          className={`min-h-[48px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isPlayingThis
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100"
                          }`}
                        >
                          {isPlayingThis ? (
                            <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {isPlayingThis
                              ? isThai
                                ? "หยุดอ่าน"
                                : "Stop"
                              : isThai
                                ? "ฟังเสียงเตือน"
                                : "Listen"}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={checkingRoutineId === item.id}
                          onClick={() => void handleCompleteDueRoutine(item)}
                          className="min-h-[48px] px-4 sm:px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {checkingRoutineId === item.id
                              ? isThai
                                ? "กำลังบันทึก..."
                                : "Saving..."
                              : isMed
                                ? isThai
                                  ? "ทานแล้ว"
                                  : "Done (Taken)"
                                : isThai
                                  ? "ทำแล้ว"
                                  : "Mark Done"}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Isolated Multi-Profile & AI Persona Switcher */}
      <section
        aria-label={isThai ? "สลับโปรไฟล์ผู้ใช้และบุคลิก AI" : "Switch Profile & AI Personality"}
        className="bg-white border border-[#E5E5E2] rounded-[10px] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-1 shrink-0">
            <Users className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
            <span>{isThai ? "โปรไฟล์:" : "Profile:"}</span>
          </span>
          {publicProfiles.map((prof) => {
            const isSelected = prof.id === activeProfileId;
            return (
              <button
                key={prof.id}
                type="button"
                disabled={switchingProfile || isSelected}
                onClick={() => onSwitchProfile?.(prof.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-[8px] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  isSelected
                    ? "bg-slate-900 text-white cursor-default"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer disabled:opacity-50"
                }`}
              >
                <span>{prof.label}</span>
                <span
                  className={`text-[10px] ${
                    isSelected ? "text-rose-200" : "text-slate-500"
                  }`}
                >
                  · {prof.aiVoiceRoleLabel}
                </span>
              </button>
            );
          })}
        </div>

        {onOpenManageProfiles && (
          <button
            type="button"
            onClick={onOpenManageProfiles}
            className="min-h-[38px] px-3 py-1.5 rounded-[8px] border border-[#E5E5E2] hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
            <span>
              {isThai ? "เพิ่มโปรไฟล์ / ปรับบุคลิก AI" : "Manage Profiles & Persona"}
            </span>
          </button>
        )}
      </section>

      {/* Smart Home Accessory Tiles (balanced 3-column layout without ESP32 speaker selector) */}
      <section aria-label={isThai ? "แผงอุปกรณ์บ้าน" : "Home Accessories"}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Tile 1: ESP32 INMP441 Microphone (with Web fallback) */}
          <button
            type="button"
            onClick={() => {
              if (hasHardwareMic) {
                if (isActive) {
                  onStopSession();
                } else {
                  onStartSession();
                }
                return;
              }
              if (isActive && hasMic) {
                onToggleMute();
              } else if (!isActive) {
                onStartSession();
              }
            }}
            className={`min-h-[104px] text-left p-4 rounded-[10px] border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
              isLive && (!isMuted || hasHardwareMic) && !isHardwarePaused && !isAiPlaybackActive
                ? "bg-rose-600 border-rose-600 text-white"
                : "bg-white border-[#E5E5E2] text-slate-900 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 ${
                  isLive && (!isMuted || hasHardwareMic) && !isHardwarePaused && !isAiPlaybackActive
                    ? "bg-white/20 text-white"
                    : hasHardwareMic
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {isMuted && !hasHardwareMic ? (
                  <MicOff className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <Mic className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </span>
              {isActive && elapsedSeconds > 0 ? (
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isLive && (!isMuted || hasHardwareMic) && !isHardwarePaused && !isAiPlaybackActive
                      ? "text-rose-100"
                      : "text-slate-500"
                  }`}
                >
                  {formatDuration(elapsedSeconds)}
                </span>
              ) : (
                hasHardwareMic && (
                  <span
                    className={`text-[11px] font-medium ${
                      isLive && !isAiPlaybackActive ? "text-rose-100" : "text-emerald-700"
                    }`}
                  >
                    {activeMicBoardLabel}
                  </span>
                )
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {hasHardwareMic
                  ? isThai
                    ? "ไมค์ INMP441 (ESP32)"
                    : "INMP441 Mic (ESP32)"
                  : isThai
                    ? "ไมค์ INMP441 / เว็บสำรอง"
                    : "INMP441 / Web Mic"}
              </p>
              <p
                className={`text-xs truncate mt-0.5 ${
                  isLive && (!isMuted || hasHardwareMic) && !isHardwarePaused && !isAiPlaybackActive
                    ? "text-rose-100"
                    : "text-slate-500"
                }`}
              >
                {!isActive
                  ? hasHardwareMic
                    ? isThai
                      ? "พร้อมคุยกับโนแลน (แตะเริ่ม)"
                      : "Ready (tap to talk)"
                    : isThai
                      ? "แตะเริ่มคุย (ต่อ INMP441 บน ESP32)"
                      : "Tap to talk (connect INMP441 to ESP32)"
                  : isMuted && !hasHardwareMic
                    ? isThai
                      ? "ปิดไมค์ชั่วคราว"
                      : "Muted (tap to open)"
                    : isAiPlaybackActive && echoSafeMode
                      ? isThai
                        ? "พักไมค์กันเสียงสะท้อน"
                        : "Paused (Echo-Safe)"
                      : hasHardwareMic
                        ? isThai
                          ? "กำลังรับเสียงเข้าโนแลน"
                          : "Streaming to Nolan"
                        : isThai
                          ? "เปิดรับเสียงอยู่"
                          : "Listening live"}
              </p>
            </div>
          </button>

          {/* Tile 2: Echo-Safe Half-Duplex Shield */}
          <button
            type="button"
            onClick={() => onToggleEchoSafe?.(!echoSafeMode)}
            className={`min-h-[104px] text-left p-4 rounded-[10px] border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
              echoSafeMode
                ? "bg-white border-[#E5E5E2] text-slate-900 hover:border-slate-300"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 ${
                  echoSafeMode
                    ? "bg-slate-900 text-white"
                    : "bg-amber-200 text-amber-900"
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <span
                className={`text-[11px] font-medium ${
                  echoSafeMode ? "text-emerald-700" : "text-amber-800"
                }`}
              >
                {echoSafeMode
                  ? isThai
                    ? "เปิดอยู่"
                    : "ON"
                  : isThai
                    ? "ปิดอยู่"
                    : "OFF"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {isThai ? "กันเสียงเอคโค่" : "Echo-Safe Guard"}
              </p>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {isAiPlaybackActive && echoSafeMode
                  ? isThai
                    ? "กำลังพักไมค์ขณะลำโพงพูด"
                    : "Mic paused during reply"
                  : isThai
                    ? "แตะเพื่อเปิด/ปิดโหมดกันวน"
                    : "Prevents speaker feedback"}
              </p>
            </div>
          </button>

          {/* Tile 4: Daily Routines & Care */}
          <button
            type="button"
            onClick={() => (onOpenRoutines ? onOpenRoutines() : onOpenHistory?.())}
            className="min-h-[104px] text-left p-4 rounded-[10px] border bg-white border-[#E5E5E2] text-slate-900 hover:border-slate-300 transition-colors cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-[8px] bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold tabular-nums text-slate-700">
                {publicSummary
                  ? `${publicSummary.routinesDoneToday}/${publicSummary.routinesTotal}`
                  : "0/0"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {isThai ? "กิจวัตรและยาวันนี้" : "Today's Routines"}
              </p>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {publicSummary && publicSummary.activeAlertsCount > 0
                  ? isThai
                    ? `มีแจ้งเตือน ${publicSummary.activeAlertsCount} รายการ`
                    : `${publicSummary.activeAlertsCount} active alerts`
                  : isThai
                    ? "แตะดูตารางยาและเช็กอิน"
                    : "View meds & schedule"}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Connected Hardware Nodes Strip (when ESP32-S3 or ESP32-C6 boards are online, or quick setup link) */}
      <section className="bg-white border border-[#E5E5E2] rounded-[10px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 min-w-0">
          <Cpu className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          {connectedDevices.length > 0 ? (
            connectedDevices.map((dev, idx) => (
              <span key={dev.deviceId} className="inline-flex items-center gap-1.5">
                {idx > 0 && <span aria-hidden="true" className="text-slate-300">|</span>}
                <span className="font-medium text-slate-900">{dev.deviceName}</span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-[11px] text-slate-600">
                  {dev.boardModel === "esp32-c6" ? "ESP32-C6" : "ESP32-S3"}
                </span>
                <span className="text-slate-400">·</span>
                <span className={dev.conversationActive ? "text-emerald-700 font-medium" : "text-slate-500"}>
                  {dev.conversationActive
                    ? isThai
                      ? "พร้อมพูด"
                      : "Active"
                    : isThai
                      ? "พักรอปุ่ม"
                      : "Standby"}
                </span>
              </span>
            ))
          ) : (
            <span className="text-slate-600">
              {isThai
                ? "รองรับลำโพงบ้าน ESP32-S3 และ ESP32-C6 (ใช้เสียงผ่านมือถือได้ทันทีแม้ยังไม่ต่อบอร์ด)"
                : "Supports ESP32-S3 & ESP32-C6 speakers (works on Phone audio immediately)"}
            </span>
          )}
        </div>
        {onOpenDevices && (
          <button
            type="button"
            onClick={onOpenDevices}
            className="min-h-[36px] px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isThai ? "ตั้งค่า ESP32-S3 / C6" : "Setup ESP32"}
          </button>
        )}
      </section>

      {/* Main Split Workspace: Home Controls (Left) + Conversation / Fact-Check Room (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Column: Focal Control Tile */}
        <section className="lg:col-span-5 bg-white border border-[#E5E5E2] rounded-[10px] p-4 sm:p-6 space-y-4">
          {/* Status Banner */}
          <div
            className={`px-4 py-3 rounded-[8px] border flex items-center justify-between gap-2 text-xs sm:text-sm ${
              isAiPlaybackActive && echoSafeMode
                ? "bg-amber-50 border-amber-200 text-amber-950"
                : isLive
                  ? "bg-rose-50 border-rose-200 text-rose-950"
                  : "bg-slate-50 border-[#E5E5E2] text-slate-700"
            }`}
          >
            <span className="inline-flex items-center gap-2 font-medium min-w-0">
              {isAiPlaybackActive && !isHardwarePaused ? (
                <Volume2 className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              ) : (
                <Mic
                  className={`w-4 h-4 shrink-0 ${
                    isLive && !isHardwarePaused && !isMuted ? "text-rose-600" : "text-slate-400"
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{statusText}</span>
            </span>
            {isActive && (
              <span className="font-mono tabular-nums text-xs text-slate-600 shrink-0">
                {formatDuration(elapsedSeconds)}
              </span>
            )}
          </div>

          {/* 1 Dominant Focal Action Button */}
          {!isActive ? (
            <button
              type="button"
              onClick={onStartSession}
              className="w-full min-h-[58px] px-6 rounded-[8px] bg-[#132053] hover:bg-[#0E1840] active:scale-[0.99] text-white text-lg font-bold inline-flex items-center justify-center gap-3 transition-all cursor-pointer"
            >
              <Mic className="w-6 h-6" aria-hidden="true" />
              <span>
                {isThai
                  ? `แตะเพื่อเริ่มคุยกับ ${activeAiRoleLabel}`
                  : `Tap to Talk with ${activeAiRoleLabel}`}
              </span>
            </button>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onStopSession}
                className="w-full min-h-[56px] px-5 rounded-[8px] bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <PhoneOff className="w-5 h-5" aria-hidden="true" />
                <span>{isThai ? "จบการสนทนา" : "End Conversation"}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                {hasMic && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`min-h-[48px] px-3 rounded-[8px] border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isMuted
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-slate-50 border-[#E5E5E2] text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {isMuted ? (
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {isMuted
                        ? isThai
                          ? "เปิดไมค์"
                          : "Unmute"
                        : isThai
                          ? "ปิดไมค์"
                          : "Mute"}
                    </span>
                  </button>
                )}

                {onToggleHardwarePause && (
                  <button
                    type="button"
                    onClick={() => onToggleHardwarePause(!isHardwarePaused)}
                    className={`min-h-[48px] px-3 rounded-[8px] border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isHardwarePaused
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-slate-50 border-[#E5E5E2] text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {isHardwarePaused ? (
                      <>
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>{isThai ? "คุยต่อ" : "Resume"}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>{isThai ? "พักชั่วคราว" : "Pause"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Secondary Home Shortcuts */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRightMode(rightMode === "factcheck" ? "chat" : "factcheck")}
              className={`min-h-[46px] px-3 rounded-[8px] border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                rightMode === "factcheck"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-[#E5E5E2] bg-slate-50 hover:bg-slate-100 text-slate-800"
              }`}
            >
              <SearchCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {rightMode === "factcheck"
                  ? isThai
                    ? "กลับหน้าคุย"
                    : "Back to Chat"
                  : isThai
                    ? "ตรวจข่าวจริง/ปลอม"
                    : "Fact-Checker"}
              </span>
            </button>

            {isLive && onSparkTopic ? (
              <button
                type="button"
                onClick={onSparkTopic}
                disabled={isThinking}
                className="min-h-[46px] px-3 rounded-[8px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isThai ? "ชวนคุยเรื่องที่ชอบ" : "Spark Topic"}</span>
              </button>
            ) : (
              onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="min-h-[46px] px-3 rounded-[8px] border border-[#E5E5E2] bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  {isThai ? "ดูสรุปประจำวัน" : "Daily Summary"}
                </button>
              )
            )}
          </div>

          {/* Emergency SOS & Voice Cue Button */}
          <div className="pt-2 border-t border-[#E5E5E2] space-y-2">
            <button
              type="button"
              onPointerDown={handleSosBtnDown}
              onPointerUp={handleSosBtnUp}
              onPointerCancel={handleSosBtnUp}
              onPointerLeave={cancelSosHold}
              className={`w-full min-h-[52px] px-4 py-2.5 rounded-[8px] border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer select-none touch-none ${
                sosHoldMs > 0
                  ? "bg-red-700 border-red-700 text-white"
                  : "bg-red-50 border-red-200 hover:bg-red-100 text-red-800"
              }`}
            >
              <Siren className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {sosHoldMs > 0
                  ? isThai
                    ? `กดค้างฉุกเฉิน ${(sosHoldMs / 1000).toFixed(1)} / 3.0 วิ...`
                    : `Holding SOS ${(sosHoldMs / 1000).toFixed(1)} / 3.0s...`
                  : isThai
                    ? "กดค้าง 3 วินาที: ไซเรนฉุกเฉิน SOS"
                    : "Hold 3 Seconds: Emergency SOS Siren"}
              </span>
            </button>
            {sosHoldMs > 0 && (
              <div className="w-full h-2 bg-red-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-600 transition-all duration-75"
                  style={{ width: `${Math.min(100, (sosHoldMs / 3000) * 100)}%` }}
                />
              </div>
            )}
            {sosReceipt.phase === "sending" && (
              <div
                role="status"
                className="p-3 rounded-[8px] bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium text-center"
              >
                {isThai ? "กำลังส่งสัญญาณ SOS ถึงผู้ดูแล..." : "Sending SOS alert to caregiver..."}
              </div>
            )}
            {sosReceipt.phase === "sent" && (
              <div
                role="status"
                className="p-3.5 rounded-[8px] bg-red-50 border border-red-200 text-xs text-red-950 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-red-800">
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isThai
                        ? "ส่งสัญญาณแจ้งเตือนผู้ดูแลสำเร็จแล้ว"
                        : "SOS Alert Delivered to System"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSosReceipt({ phase: "idle" })}
                    className="text-[11px] text-red-700 underline cursor-pointer shrink-0"
                  >
                    {isThai ? "ปิด" : "Dismiss"}
                  </button>
                </div>
                <p className="text-red-900/90 tabular-nums leading-relaxed">
                  {isThai
                    ? `บันทึกและเปิดไซเรนแล้วเมื่อ ${new Date(sosReceipt.deliveredAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })} น.${typeof sosReceipt.latencyMs === "number" ? ` (${sosReceipt.latencyMs} ms)` : ""} · กำลังรอผู้ดูแลกดรับทราบ${sosReceipt.activeCaregiverClients > 0 ? ` (มีหน้าผู้ดูแลเปิดอยู่ ${sosReceipt.activeCaregiverClients} เครื่อง)` : ""}`
                    : `Delivered at ${new Date(sosReceipt.deliveredAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}${typeof sosReceipt.latencyMs === "number" ? ` (${sosReceipt.latencyMs} ms)` : ""} · Waiting for caregiver confirmation${sosReceipt.activeCaregiverClients > 0 ? ` (${sosReceipt.activeCaregiverClients} caregiver view active)` : ""}`}
                </p>
              </div>
            )}
            {sosReceipt.phase === "acknowledged" && (
              <div
                role="status"
                className="p-3.5 rounded-[8px] bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isThai
                        ? "ผู้ดูแลรับทราบเหตุฉุกเฉินแล้วครับ"
                        : "Caregiver Acknowledged Your SOS"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSosReceipt({ phase: "idle" })}
                    className="text-[11px] text-emerald-800 underline cursor-pointer shrink-0"
                  >
                    {isThai ? "ปิด" : "Dismiss"}
                  </button>
                </div>
                <p className="text-emerald-900 tabular-nums">
                  {isThai
                    ? `ยืนยันการรับทราบเมื่อ ${new Date(sosReceipt.acknowledgedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น. กรุณานั่งพักอยู่กับที่อย่างปลอดภัยนะครับ`
                    : `Confirmed at ${new Date(sosReceipt.acknowledgedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}. Please stay seated safely.`}
                </p>
              </div>
            )}
            {sosReceipt.phase === "error" && (
              <div
                role="alert"
                className="p-3 rounded-[8px] bg-red-100 border border-red-300 text-xs text-red-900 flex items-center justify-between gap-2"
              >
                <span>{sosReceipt.message}</span>
                <button
                  type="button"
                  onClick={triggerSos3Sec}
                  className="px-2.5 py-1 rounded-lg bg-red-700 text-white font-medium cursor-pointer shrink-0"
                >
                  {isThai ? "ลองใหม่" : "Retry"}
                </button>
              </div>
            )}
          </div>

          {errorMessage && (
            <div role="alert" className="p-3.5 rounded-[8px] bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMessage}
            </div>
          )}

          {fallbackNotice && (
            <div
              role="status"
              className="p-3.5 rounded-[8px] bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2"
            >
              <span>{fallbackNotice}</span>
              <button
                type="button"
                onClick={onDismissFallbackNotice}
                className="min-h-[36px] px-2 text-amber-900 underline shrink-0 cursor-pointer"
              >
                {isThai ? "ปิด" : "Dismiss"}
              </button>
            </div>
          )}

          {micWarning && (
            <div role="status" className="p-3.5 rounded-[8px] bg-slate-100 border border-[#E5E5E2] text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>{micWarning}</span>
              {isActive && !hasMic && (
                <button
                  type="button"
                  onClick={onStartSession}
                  className="min-h-[36px] px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer shrink-0"
                >
                  {isThai ? "แตะเปิดไมค์ iPhone" : "Enable Mic"}
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Live Conversation & Fact-Checker */}
        <section className="lg:col-span-7 bg-white border border-[#E5E5E2] rounded-[10px] flex flex-col min-h-[420px] sm:min-h-[520px] max-h-[78vh]">
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#E5E5E2] flex items-center justify-between gap-2">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-[8px]">
              <button
                type="button"
                onClick={() => setRightMode("chat")}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  rightMode === "chat"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {isThai ? "สนทนาโต้ตอบ 2 ทาง" : "Live Chat"}
              </button>
              <button
                type="button"
                onClick={() => setRightMode("factcheck")}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  rightMode === "factcheck"
                    ? "bg-white text-rose-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <SearchCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isThai ? "AI ตรวจข่าวปลอม" : "Fact-Check"}</span>
              </button>
            </div>

            {rightMode === "chat" && transcript.length > 0 && (
              <button
                type="button"
                onClick={onClearTranscript}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E5E5E2] hover:bg-slate-50 text-xs text-slate-600 inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isThai ? "ล้างหน้าจอ" : "Clear"}</span>
              </button>
            )}
            {rightMode === "chat" &&
              transcript.length === 0 &&
              homeClearedAt > 0 &&
              totalArchivedMessages > 0 &&
              onRestoreTranscript && (
                <button
                  type="button"
                  onClick={onRestoreTranscript}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E5E5E2] hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isThai
                      ? `แสดงประวัติเดิม (${totalArchivedMessages})`
                      : `Show saved history (${totalArchivedMessages})`}
                  </span>
                </button>
              )}
          </div>

          {rightMode === "chat" ? (
            <>
              {(archivePool.length > 0 || selectedDay !== "live") && (
                <div className="px-4 sm:px-6 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center gap-1.5 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setSelectedDay("live")}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                      selectedDay === "live"
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-[#E5E5E2] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {isThai ? "ล่าสุด" : "Live"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDay(todayIso)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                      selectedDay === todayIso
                        ? "bg-rose-600 text-white"
                        : "bg-white border border-[#E5E5E2] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {isThai ? "วันนี้" : "Today"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDay(yesterdayIso)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                      selectedDay === yesterdayIso
                        ? "bg-rose-600 text-white"
                        : "bg-white border border-[#E5E5E2] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {isThai ? "เมื่อวาน" : "Yesterday"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDay("all")}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                      selectedDay === "all"
                        ? "bg-rose-600 text-white"
                        : "bg-white border border-[#E5E5E2] text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {isThai
                      ? `ทั้งหมด (${archivePool.length})`
                      : `All (${archivePool.length})`}
                  </button>
                  <input
                    type="date"
                    aria-label={isThai ? "เลือกดูประวัติตามวันที่" : "Pick history date"}
                    value={
                      selectedDay !== "live" && selectedDay !== "all"
                        ? selectedDay
                        : todayIso
                    }
                    onChange={(e) => {
                      if (e.target.value) setSelectedDay(e.target.value);
                    }}
                    className="min-h-[32px] px-2 py-1 rounded-lg bg-white border border-[#E5E5E2] text-xs text-slate-700 focus:outline-none focus:border-rose-500 ml-auto"
                  />
                </div>
              )}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {visibleTranscript.length === 0 ? (
                  selectedDay !== "live" ? (
                    <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center space-y-3 text-slate-500">
                      <Calendar className="w-7 h-7 text-slate-300" aria-hidden="true" />
                      <p className="text-sm font-medium text-slate-700">
                        {isThai
                          ? `ยังไม่มีบันทึกการสนทนาในวันที่ ${selectedDay === todayIso ? "วันนี้" : selectedDay === yesterdayIso ? "เมื่อวาน" : selectedDay}`
                          : `No conversations saved for ${selectedDay}`}
                      </p>
                      {availableArchiveDays.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-1.5 max-w-md pt-1">
                          {availableArchiveDays.slice(0, 7).map(([dKey, count]) => (
                            <button
                              key={dKey}
                              type="button"
                              onClick={() => setSelectedDay(dKey)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 cursor-pointer tabular-nums"
                            >
                              {dKey === todayIso
                                ? isThai
                                  ? `วันนี้ (${count})`
                                  : `Today (${count})`
                                : dKey === yesterdayIso
                                  ? isThai
                                    ? `เมื่อวาน (${count})`
                                    : `Yesterday (${count})`
                                  : `${dKey} (${count})`}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedDay("live")}
                        className="px-3.5 py-1.5 rounded-xl border border-[#E5E5E2] hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                      >
                        {isThai ? "กลับไปหน้าสนทนาล่าสุด" : "Back to live chat"}
                      </button>
                    </div>
                  ) : (
                  <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center space-y-4 text-slate-500">
                    <div className="space-y-1.5 max-w-md">
                      <p className="text-base font-semibold text-slate-900">
                        {isThai
                          ? "พร้อมชวนคุย ทบทวนความจำ และดูแลผู้สูงอายุ 65+"
                          : "Ready for 65+ interactive conversation & memory care"}
                      </p>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-500">
                        {isThai
                          ? "กดปุ่มบน ESP32 หรือแตะ “เริ่มคุย” เพื่อให้น้องอุ่นใจ (โนแลน) พูดทักทายทันที แล้วพูดคุยผ่านไมโครโฟน INMP441 และฟังเสียงตอบจากลำโพง MAX98357A ได้โดยตรง"
                          : "Press the ESP32 button or tap Start so Nolan greets immediately and communicates directly via your INMP441 mic and MAX98357A speaker."}
                      </p>
                    </div>
                    <div className="w-full max-w-md space-y-2 text-left">
                      {prompts.map((p) => (
                        <button
                          key={p}
                          type="button"
                          disabled={!isLive}
                          onClick={() => onSendText(p)}
                          className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-[8px] border border-[#E5E5E2] hover:border-slate-300 hover:bg-slate-50 text-xs sm:text-sm text-slate-700 disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  )
                ) : (
                  visibleTranscript.map((entry) => {
                    const fc = entry.factCheck;
                    if (fc) {
                      const visual = getVerdictVisual(fc.verdict);
                      const VerdictIcon = visual.Icon;
                      return (
                        <div key={entry.id} className="flex flex-col items-start">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1 tabular-nums">
                            <span>
                              {isThai ? "ผลตรวจข่าวจากน้องอุ่นใจ" : "Ounjai Verified Fact-Check"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {new Date(entry.timestamp).toLocaleTimeString(
                                isThai ? "th-TH" : "en-US",
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </span>
                          </div>
                          <div className={`w-full max-w-[96%] rounded-[10px] border p-4 space-y-3 ${visual.boxClass}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${visual.labelClass}`}>
                                <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{isThai ? fc.verdictLabelTh : fc.verdictLabelEn}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => void playFactCheckAudio(fc)}
                                className="min-h-[38px] px-3 py-1 rounded-xl bg-white border border-[#E5E5E2] hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                              >
                                {readingId === fc.id ? (
                                  <>
                                    <Square className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                                    <span>{isThai ? "หยุดฟัง" : "Stop"}</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                                    <span>{isThai ? "ฟังซ้ำ" : "Replay"}</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="bg-white/90 rounded-[8px] p-3.5 space-y-2.5 border border-[#E5E5E2]">
                              <div className="space-y-0.5">
                                <p className="text-[11px] font-semibold text-slate-500">
                                  {isThai ? "สรุปคำตอบเข้าใจง่าย" : "Quick Summary"}
                                </p>
                                <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed font-semibold">
                                  {fc.simpleSummaryForElder}
                                </p>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-2 border-t border-[#E5E5E2]">
                                <span className="font-semibold text-slate-900">
                                  {isThai ? "เหตุผลและจุดสังเกต: " : "Why & red flags: "}
                                </span>
                                {fc.detailedReasoning}
                              </p>
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-[#E5E5E2] text-xs sm:text-sm text-slate-900 leading-relaxed">
                                <span className="font-semibold text-slate-900">
                                  {isThai ? "สิ่งที่ควรทำตอนนี้: " : "What to do now: "}
                                </span>
                                {fc.elderSafetyAdvice}
                              </div>
                            </div>

                            <div className="space-y-1.5 text-xs text-slate-700">
                              <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                                <span>
                                  {isThai
                                    ? `ตรวจสอบเทียบจาก ${fc.sourcesChecked.length} แหล่งที่เชื่อถือได้:`
                                    : `Verified across ${fc.sourcesChecked.length} trusted sources:`}
                                </span>
                              </div>
                              <p className="text-slate-700 leading-relaxed">
                                {fc.sourcesChecked.join(" · ")}
                              </p>
                              {fc.sourceLinks.length > 0 && (
                                <div className="flex flex-col gap-1 pt-0.5">
                                  {fc.sourceLinks.slice(0, 3).map((src) => (
                                    <a
                                      key={src.url}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-rose-700 hover:underline break-all"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>
                                        {src.agencyOrOutlet
                                          ? `${src.agencyOrOutlet}: ${src.title}`
                                          : src.title}
                                      </span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={entry.id}
                        className={`flex flex-col ${
                          entry.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1 tabular-nums">
                          <span>
                            {entry.role === "user"
                              ? patientName
                              : activeAiRoleLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {new Date(entry.timestamp).toLocaleTimeString(
                              isThai ? "th-TH" : "en-US",
                              { hour: "2-digit", minute: "2-digit" }
                            )}
                          </span>
                        </div>
                        <div
                          className={`max-w-[88%] rounded-[10px] px-4 py-3 text-[15px] leading-relaxed ${
                            entry.role === "user"
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-900"
                          }`}
                        >
                          {entry.text}
                        </div>
                      </div>
                    );
                  })
                )}

                {isThinking && (
                  <div className="flex flex-col items-start">
                    <span className="text-xs text-slate-500">
                      {isThai ? "น้องอุ่นใจกำลังเรียบเรียงคำตอบ..." : "Ounjai is thinking..."}
                    </span>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {selectedDay === "live" && (
                <div className="px-3.5 sm:px-4 pt-2.5 pb-1 border-t border-[#E5E5E2] flex items-center gap-1.5 overflow-x-auto">
                  <span className="text-[11px] font-medium text-slate-500 shrink-0 mr-0.5">
                    {isThai ? "ชวนคุย:" : "Try:"}
                  </span>
                  <button
                    type="button"
                    disabled={!isLive}
                    onClick={() =>
                      onSendText(
                        isThai
                          ? "ชวนเล่นเกมทวนความจำคำศัพท์ 3 คำแบบสนุกๆ หน่อยครับ"
                          : "Let's play a gentle 3-word memory game together"
                      )
                    }
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none transition-colors"
                  >
                    {isThai ? "ทวนความจำสนุกๆ" : "Memory game"}
                  </button>
                  <button
                    type="button"
                    disabled={!isLive}
                    onClick={() =>
                      onSendText(
                        isThai
                          ? "ชวนฉันเล่าเรื่องความทรงจำดีๆ หรือกับข้าวจานโปรดสมัยก่อนหน่อยครับ"
                          : "Ask me to share a happy memory or favorite recipe from the past"
                      )
                    }
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none transition-colors"
                  >
                    {isThai ? "เล่าเรื่องสมัยก่อน" : "Past story"}
                  </button>
                  <button
                    type="button"
                    disabled={!isLive}
                    onClick={() =>
                      onSendText(
                        isThai
                          ? "วันนี้มียาหรือกิจวัตรอะไรต้องทำบ้างครับ ช่วยเตือนสั้นๆ เข้าใจง่ายทีละข้อ"
                          : "Remind me simply of today's medicine and daily routine step by step"
                      )
                    }
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none transition-colors"
                  >
                    {isThai ? "เตือนยาวันนี้" : "Today's meds"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightMode("factcheck")}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-xs font-medium text-rose-700 shrink-0 cursor-pointer transition-colors"
                  >
                    {isThai ? "เช็กข่าวที่สงสัย" : "Check news"}
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="p-3.5 sm:p-4 border-t border-[#E5E5E2] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={!isLive}
                  placeholder={
                    isLive
                      ? isThai
                        ? "พิมพ์คุยหรือถามน้องอุ่นใจได้ที่นี่..."
                        : "Type a message for Ounjai..."
                      : isThai
                        ? "แตะเริ่มคุยด้านซ้ายก่อนพิมพ์..."
                        : "Tap Start first to type..."
                  }
                  className="flex-1 min-w-0 h-12 px-4 rounded-[8px] bg-slate-50 border border-[#E5E5E2] text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-rose-500 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!isLive || !draft.trim()}
                  className="h-12 px-5 rounded-[8px] bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{isThai ? "ส่ง" : "Send"}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  {isThai
                    ? "ตรวจข่าวจริง/ปลอม และลิงก์น่าสงสัย"
                    : "AI Fact-Checker & Scam Detection"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isThai
                    ? "เช็กข้อความจากไลน์ ข่าวแชร์ หรือ SMS น่าสงสัยเทียบกับแหล่งข่าวหลักและหน่วยงานรัฐ พร้อมอธิบายเหตุผลด้วยคำเข้าใจง่าย"
                    : "Cross-checks forwarded messages, health claims, and suspicious SMS with trusted news and official agencies."}
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runFactCheck();
                }}
                className="space-y-3"
              >
                <textarea
                  rows={3}
                  value={claimInput}
                  onChange={(e) => setClaimInput(e.target.value)}
                  placeholder={
                    isThai
                      ? "วางข้อความจากไลน์ ข่าวแชร์ หรือ SMS ที่สงสัยที่นี่..."
                      : "Paste forwarded message, health claim, or suspicious SMS here..."
                  }
                  className="w-full p-3.5 rounded-[8px] bg-slate-50 border border-[#E5E5E2] text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-rose-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FACT_CHECK_EXAMPLES[language].map((ex) => (
                      <button
                        key={ex.label}
                        type="button"
                        disabled={checkingFact}
                        onClick={() => {
                          setClaimInput(ex.claim);
                          void runFactCheck(ex.claim, ex.category);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E5E5E2] bg-white hover:bg-slate-50 text-xs text-slate-700 cursor-pointer disabled:opacity-50"
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={checkingFact || !claimInput.trim()}
                    className="min-h-[44px] px-5 rounded-[8px] bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 shrink-0 transition-colors"
                  >
                    <SearchCheck className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {checkingFact
                        ? isThai
                          ? "กำลังตรวจสอบ..."
                          : "Checking..."
                        : isThai
                          ? "ตรวจสอบความจริง"
                          : "Verify Claim"}
                    </span>
                  </button>
                </div>
              </form>

              {factError && (
                <div role="alert" className="p-3.5 rounded-[8px] bg-red-50 border border-red-200 text-xs text-red-800">
                  {factError}
                </div>
              )}

              {activeFactResult && (
                <div
                  className={`p-4 sm:p-5 rounded-[10px] border space-y-4 ${
                    getVerdictVisual(activeFactResult.verdict).boxClass
                  }`}
                >
                  {(() => {
                    const visual = getVerdictVisual(activeFactResult.verdict);
                    const VerdictIcon = visual.Icon;
                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className={`inline-flex items-center gap-2 text-sm font-semibold ${visual.labelClass}`}>
                            <VerdictIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>
                              {isThai
                                ? activeFactResult.verdictLabelTh
                                : activeFactResult.verdictLabelEn}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 tabular-nums">
                            {new Date(activeFactResult.timestamp).toLocaleString(
                              isThai ? "th-TH" : "en-US",
                              { dateStyle: "medium", timeStyle: "short" }
                            )}{" "}
                            · {activeFactResult.sourcesChecked.slice(0, 3).join(", ")}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void playFactCheckAudio(activeFactResult)}
                          className="min-h-[44px] px-4 py-2 rounded-[8px] bg-white border border-[#E5E5E2] hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {readingId === activeFactResult.id ? (
                            <>
                              <Square className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                              <span>{isThai ? "หยุดเสียงอ่าน" : "Stop Audio"}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                              <span>{isThai ? "ฟังเสียงอธิบาย" : "Listen"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })()}

                  <div className="bg-white/85 rounded-[8px] p-4 space-y-3 border border-[#E5E5E2]">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        {isThai ? "สรุปเข้าใจง่ายสำหรับคุณตาคุณยาย" : "Simple Summary"}
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {activeFactResult.simpleSummaryForElder}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E5E5E2]">
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        {isThai ? "เหตุผลอย่างละเอียด" : "Detailed Reasoning"}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {activeFactResult.detailedReasoning}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E5E5E2]">
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        {isThai ? "ข้อเท็จจริงที่ถูกต้อง" : "Verified Reality"}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {activeFactResult.verifiedTruth}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E5E5E2]">
                      <p className="text-xs font-semibold text-slate-900 mb-1">
                        {isThai ? "คำแนะนำเพื่อความปลอดภัย" : "Safety Advice"}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                        {activeFactResult.elderSafetyAdvice}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>
                        {isThai
                          ? `ตรวจสอบเทียบจาก ${activeFactResult.sourcesChecked.length} แหล่งข่าวและหน่วยงานที่เชื่อถือได้:`
                          : `Verified across ${activeFactResult.sourcesChecked.length} trusted news & official sources:`}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {activeFactResult.sourcesChecked.join(" · ")}
                    </p>
                    {activeFactResult.sourceLinks.length > 0 && (
                      <div className="flex flex-col gap-1.5 pt-1">
                        {activeFactResult.sourceLinks.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-rose-700 hover:underline break-all"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {src.agencyOrOutlet ? `${src.agencyOrOutlet}: ${src.title}` : src.title}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {visibleFactChecks.length > 0 && (
                <div className="pt-4 border-t border-[#E5E5E2] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {isThai
                        ? `ประวัติตรวจข่าวที่บันทึกไว้ (${visibleFactChecks.length} รายการ)`
                        : `Saved Fact-Checks (${visibleFactChecks.length})`}
                    </span>
                    {onOpenHistory && (
                      <button
                        type="button"
                        onClick={onOpenHistory}
                        className="text-rose-700 hover:underline font-medium cursor-pointer"
                      >
                        {isThai ? "ดูประวัติทั้งหมด" : "View Archive"}
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-200 border border-[#E5E5E2] rounded-[8px] bg-slate-50/50">
                    {visibleFactChecks.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveFactResult(item)}
                        className="w-full min-h-[48px] text-left px-4 py-3 hover:bg-white transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className={`font-semibold ${getVerdictVisual(item.verdict).labelClass}`}>
                            {isThai ? item.verdictLabelTh : item.verdictLabelEn}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {new Date(item.timestamp).toLocaleDateString(
                              isThai ? "th-TH" : "en-US",
                              { day: "numeric", month: "short" }
                            )}{" "}
                            {new Date(item.timestamp).toLocaleTimeString(
                              isThai ? "th-TH" : "en-US",
                              { hour: "2-digit", minute: "2-digit" }
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-slate-800 line-clamp-1">{item.claim}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
