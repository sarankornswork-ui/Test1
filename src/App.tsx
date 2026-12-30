import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { AlertTriangle, VolumeX, X } from "lucide-react";
import { careNotificationService } from "./services/careNotificationService";
import { SuperAppHeader } from "./components/SuperAppHeader";
import { HomeConversationSheet } from "./components/HomeConversationSheet";
import { SuperAppInbox } from "./components/SuperAppInbox";
import { SettingsPopup } from "./components/SettingsPopup";
import { SettingsScreen, type AppThemeMode } from "./components/SettingsScreen";
import { CaregiverPasscodeScreen } from "./components/CaregiverPasscodeScreen";
import { SuperAppSkeleton } from "./components/SuperAppSkeleton";
import {
  useLiveVoiceSession,
  type HybridStateUpdatePayload,
  type SpeakerPlaybackStatePayload,
} from "./hooks/useLiveVoiceSession";
import type {
  CarePublicSummary,
  CareVaultSnapshot,
  CaregiverAlert,
  FactCheckRecord,
  HybridCompanionState,
  SpokenLanguage,
  TranscriptEntry,
} from "./types/assistant";

const CaregiverCarouselView = lazy(() =>
  import("./components/CaregiverCarouselView").then((m) => ({
    default: m.CaregiverCarouselView,
  }))
);

type ActiveView = "home" | "passcode" | "caregiver" | "inbox" | "settings";

const CARE_TOKEN_STORAGE_KEY = "ounjai_care_session_token_v1";
const LANGUAGE_STORAGE_KEY = "ounjai_language_v1";
const THEME_STORAGE_KEY = "ounjai_theme_mode_v1";
const APP_LOGO_STORAGE_KEY = "ounjai_custom_app_logo_v1";
const DEFAULT_APP_LOGO = "/assets/aistudio/IMG_5872_a11c2d4f.jpeg";

function loadStoredTheme(): AppThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function loadStoredLanguage(): SpokenLanguage {
  if (typeof window === "undefined") return "th";
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "en" ? "en" : "th";
  } catch {
    return "th";
  }
}

function loadStoredCareToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CARE_TOKEN_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

function loadStoredAppLogo(): string {
  if (typeof window === "undefined") return DEFAULT_APP_LOGO;
  try {
    const raw = window.localStorage.getItem(APP_LOGO_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : DEFAULT_APP_LOGO;
  } catch {
    return DEFAULT_APP_LOGO;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>("home");
  const [isSettingsPopupOpen, setIsSettingsPopupOpen] = useState(false);
  const [language, setLanguage] = useState<SpokenLanguage>(loadStoredLanguage);
  const [themeMode, setThemeMode] = useState<AppThemeMode>(loadStoredTheme);
  const isEn = language === "en";

  // App Logo
  const [appLogoUrl] = useState<string>(loadStoredAppLogo);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", themeMode === "dark");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore
    }
  }, [themeMode]);

  // Backend state
  const [publicSummary, setPublicSummary] = useState<CarePublicSummary | null>(null);
  const [passcodeConfigured, setPasscodeConfigured] = useState(false);
  const [passcodeSource, setPasscodeSource] = useState<"env" | "claimed" | "unclaimed">("unclaimed");
  const [initialLoading, setInitialLoading] = useState(true);
  const [launchSkeletonMinDone, setLaunchSkeletonMinDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLaunchSkeletonMinDone(true);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, []);

  const showLaunchSkeleton = initialLoading || !launchSkeletonMinDone;

  // Caregiver Bearer token
  const initialCareToken = loadStoredCareToken();
  const [careToken, setCareToken] = useState<string | null>(initialCareToken);
  const careTokenRef = useRef<string | null>(initialCareToken);
  const [vault, setVault] = useState<CareVaultSnapshot | null>(null);
  const [loadingVault, setLoadingVault] = useState(false);

  const [hybridState, setHybridState] = useState<HybridCompanionState | null>(null);
  const [liveAlert, setLiveAlert] = useState<CaregiverAlert | null>(null);
  const [alertList, setAlertList] = useState<CaregiverAlert[]>([]);
  const [sirenPlaying, setSirenPlaying] = useState(false);
  const [switchingProfile, setSwitchingProfile] = useState(false);
  const sirenAudioCtxRef = useRef<AudioContext | null>(null);
  const sirenStopTimerRef = useRef<number | null>(null);

  const stopWebSiren = useCallback(() => {
    if (sirenStopTimerRef.current !== null) {
      window.clearTimeout(sirenStopTimerRef.current);
      sirenStopTimerRef.current = null;
    }
    if (sirenAudioCtxRef.current) {
      sirenAudioCtxRef.current.close().catch(() => {});
      sirenAudioCtxRef.current = null;
    }
    setSirenPlaying(false);
    void fetch("/api/care/sos-silence", {
      method: "POST",
      headers: { "X-Requested-With": "XMLHttpRequest" },
    }).catch(() => {});
  }, []);

  const startWebSiren = useCallback(() => {
    stopWebSiren();
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      sirenAudioCtxRef.current = ctx;

      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const masterGain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.value = 1020;

      lfo.type = "sine";
      lfo.frequency.value = 2.4;
      lfoGain.gain.value = 320;

      masterGain.gain.value = 0.22;

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start();
      lfo.start();
      setSirenPlaying(true);

      sirenStopTimerRef.current = window.setTimeout(() => {
        stopWebSiren();
      }, 10000);
    } catch {
      setSirenPlaying(false);
    }
  }, [stopWebSiren]);

  useEffect(() => {
    return () => {
      stopWebSiren();
    };
  }, [stopWebSiren]);

  const fetchPublicSummaryAndAuth = useCallback(async () => {
    try {
      const [sumRes, authRes] = await Promise.all([
        fetch("/api/care/public-summary"),
        fetch("/api/care/auth/status"),
      ]);
      if (sumRes.ok) {
        const sumData = (await sumRes.json()) as {
          ok?: boolean;
          summary?: CarePublicSummary;
        };
        if (sumData.summary) {
          setPublicSummary(sumData.summary);
        }
      }
      if (authRes.ok) {
        const authData = (await authRes.json()) as {
          passcodeConfigured?: boolean;
          source?: "env" | "claimed" | "unclaimed";
        };
        if (typeof authData.passcodeConfigured === "boolean") {
          setPasscodeConfigured(authData.passcodeConfigured);
        }
        if (authData.source) {
          setPasscodeSource(authData.source);
        }
      }
    } catch {
      // ignore transient startup polling failures
    } finally {
      setInitialLoading(false);
    }
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}): Promise<Response> => {
      const token = careTokenRef.current;
      const headers = new Headers(options.headers || {});
      headers.set("X-Requested-With", "XMLHttpRequest");
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      const response = await fetch(url, { ...options, headers });
      if (response.status === 401) {
        careTokenRef.current = null;
        setCareToken(null);
        setVault(null);
        try {
          window.localStorage.removeItem(CARE_TOKEN_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      return response;
    },
    []
  );

  const fetchVault = useCallback(async () => {
    if (!careTokenRef.current) return;
    setLoadingVault(true);
    try {
      const res = await authFetch("/api/care/vault");
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          vault?: CareVaultSnapshot;
        };
        if (data.vault) {
          setVault(data.vault);
          if (data.vault.alerts) {
            setAlertList(data.vault.alerts);
          }
        }
      }
    } finally {
      setLoadingVault(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void fetchPublicSummaryAndAuth();
    if (careTokenRef.current) {
      void fetchVault();
    }
  }, [fetchPublicSummaryAndAuth, fetchVault]);

  // view state managed in memory

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  const handleCareAlert = useCallback(
    (alert: CaregiverAlert) => {
      setLiveAlert(alert);
      setAlertList((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)]);
      void careNotificationService.notifyAlert(alert);
      if (alert.category === "sos_button") {
        startWebSiren();
      }
      void fetchPublicSummaryAndAuth();
      if (careTokenRef.current) {
        void fetchVault();
      }
    },
    [fetchPublicSummaryAndAuth, fetchVault, startWebSiren]
  );

  const voice = useLiveVoiceSession({
    activeProfileId: publicSummary?.activeProfileId,
    onCareAlert: handleCareAlert,
    onHybridState: (payload) => {
      if (payload.hybrid) setHybridState(payload.hybrid);
    },
  });

  const handleCareAlertRef = useRef(handleCareAlert);
  const applyHybridRef = useRef(voice.applyExternalHybridState);
  const applyPlaybackRef = useRef(voice.applyExternalSpeakerPlaybackState);
  const appendHybridTranscriptRef = useRef(voice.appendHybridTranscriptEntry);
  const applyTranscriptSnapshotRef = useRef(voice.applyHomeTranscriptSnapshot);
  const applyTranscriptClearedRef = useRef(voice.applyHomeTranscriptCleared);
  const refreshTranscriptRef = useRef(voice.refreshTranscriptFromServer);
  const playHybridAudioWavRef = useRef(voice.playHybridAudioWav);
  const startSessionRef = useRef(voice.startSession);
  const stopSessionRef = useRef(voice.stopSession);
  const stopWebSirenRef = useRef(stopWebSiren);
  const fetchVaultRef = useRef(fetchVault);
  const fetchPublicSummaryRef = useRef(fetchPublicSummaryAndAuth);
  const voiceStatusRef = useRef(voice.status);
  const languageRef = useRef(language);

  useEffect(() => {
    handleCareAlertRef.current = handleCareAlert;
  }, [handleCareAlert]);
  useEffect(() => {
    applyHybridRef.current = voice.applyExternalHybridState;
  }, [voice.applyExternalHybridState]);
  useEffect(() => {
    applyPlaybackRef.current = voice.applyExternalSpeakerPlaybackState;
  }, [voice.applyExternalSpeakerPlaybackState]);
  useEffect(() => {
    appendHybridTranscriptRef.current = voice.appendHybridTranscriptEntry;
  }, [voice.appendHybridTranscriptEntry]);
  useEffect(() => {
    applyTranscriptSnapshotRef.current = voice.applyHomeTranscriptSnapshot;
  }, [voice.applyHomeTranscriptSnapshot]);
  useEffect(() => {
    applyTranscriptClearedRef.current = voice.applyHomeTranscriptCleared;
  }, [voice.applyHomeTranscriptCleared]);
  useEffect(() => {
    refreshTranscriptRef.current = voice.refreshTranscriptFromServer;
  }, [voice.refreshTranscriptFromServer]);
  useEffect(() => {
    playHybridAudioWavRef.current = voice.playHybridAudioWav;
  }, [voice.playHybridAudioWav]);
  useEffect(() => {
    startSessionRef.current = voice.startSession;
  }, [voice.startSession]);
  useEffect(() => {
    stopSessionRef.current = voice.stopSession;
  }, [voice.stopSession]);
  useEffect(() => {
    stopWebSirenRef.current = stopWebSiren;
  }, [stopWebSiren]);
  useEffect(() => {
    fetchVaultRef.current = fetchVault;
  }, [fetchVault]);
  useEffect(() => {
    fetchPublicSummaryRef.current = fetchPublicSummaryAndAuth;
  }, [fetchPublicSummaryAndAuth]);
  useEffect(() => {
    voiceStatusRef.current = voice.status;
  }, [voice.status]);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Persistent public Hybrid Companion WebSocket (/ws/hybrid)
  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      ws = new WebSocket(`${protocol}//${window.location.host}/ws/hybrid`);

      ws.onopen = () => {
        void refreshTranscriptRef.current();
        void fetchPublicSummaryRef.current();
        if (careTokenRef.current) {
          void fetchVaultRef.current();
        }
        if (pingTimer !== null) window.clearInterval(pingTimer);
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: "ping" }));
            } catch {
              // ignore
            }
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as HybridStateUpdatePayload &
            SpeakerPlaybackStatePayload & {
              type?: string;
              summary?: CarePublicSummary;
              alert?: CaregiverAlert;
              alertId?: string;
              acknowledgedAt?: number;
              id?: string;
              role?: "user" | "assistant";
              text?: string;
              timestamp?: number;
              isFinal?: boolean;
              data?: string;
              factCheck?: FactCheckRecord;
              entries?: TranscriptEntry[];
              homeClearedAt?: number;
              clearedAt?: number;
              totalMessages?: number;
              record?: FactCheckRecord;
            };
          if (msg.summary) {
            setPublicSummary(msg.summary);
          }
          if (msg.hybrid) {
            setHybridState(msg.hybrid);
          }
          if (msg.type === "hybrid_state") {
            applyHybridRef.current(msg);
            const hasHardwareMic = (msg.hybrid?.esp32MicOnlineCount ?? 0) > 0;
            if (
              !hasHardwareMic &&
              msg.autoStartSeamless &&
              (msg.trigger === "esp32_start" || msg.trigger === "simulator_start") &&
              (voiceStatusRef.current === "idle" || voiceStatusRef.current === "error")
            ) {
              void startSessionRef.current(languageRef.current, false);
            }
          } else if (msg.type === "home_transcript_snapshot" && Array.isArray(msg.entries)) {
            applyTranscriptSnapshotRef.current(
              msg.entries,
              typeof msg.homeClearedAt === "number" ? msg.homeClearedAt : 0,
              typeof msg.totalMessages === "number" ? msg.totalMessages : msg.entries.length
            );
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "home_transcript_cleared") {
            applyTranscriptClearedRef.current(
              typeof msg.clearedAt === "number" ? msg.clearedAt : Date.now()
            );
          } else if (msg.type === "hybrid_transcript" && msg.id && msg.text) {
            appendHybridTranscriptRef.current({
              id: msg.id,
              role: msg.role || "assistant",
              text: msg.text,
              timestamp: msg.timestamp,
              isFinal: msg.isFinal,
              ...(msg.factCheck ? { factCheck: msg.factCheck } : {}),
            });
            if (msg.isFinal !== false && careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "care_factcheck_updated") {
            window.dispatchEvent(
              new CustomEvent("ounjai:factcheck-updated", { detail: msg.record || null })
            );
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "care_vault_sync") {
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "hybrid_audio_wav" && msg.data) {
            if (voiceStatusRef.current === "idle") {
              void playHybridAudioWavRef.current(msg.data);
            }
          } else if (msg.type === "speaker_playback_state") {
            applyPlaybackRef.current(msg);
          } else if (msg.type === "care_alert" && msg.alert) {
            handleCareAlertRef.current(msg.alert);
            if (msg.alert.category === "sos_button") {
              window.dispatchEvent(
                new CustomEvent("ounjai:sos-triggered", { detail: { alert: msg.alert } })
              );
            }
          } else if (msg.type === "care_alert_acknowledged" && msg.alertId) {
            window.dispatchEvent(
              new CustomEvent("ounjai:sos-acknowledged", {
                detail: {
                  alertId: msg.alertId,
                  acknowledgedAt: msg.acknowledgedAt || Date.now(),
                  alert: msg.alert || null,
                },
              })
            );
            setLiveAlert((prev) => (prev && prev.id === msg.alertId ? null : prev));
            setAlertList((prev) => prev.filter((a) => a.id !== msg.alertId));
            stopWebSirenRef.current();
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "profile_switched") {
            setLiveAlert(null);
            stopWebSirenRef.current();
            if (voiceStatusRef.current !== "idle") {
              stopSessionRef.current();
            }
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "care_profile_updated") {
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          } else if (msg.type === "care_routine_updated") {
            window.dispatchEvent(new CustomEvent("ounjai:routine-updated"));
            if (careTokenRef.current) {
              void fetchVaultRef.current();
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (pingTimer !== null) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (pingTimer !== null) window.clearInterval(pingTimer);
      try {
        ws?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  // Subscribe to Caregiver live WebSocket updates while unlocked
  useEffect(() => {
    if (!careToken) return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(
      `${protocol}//${window.location.host}/ws/caregiver?token=${encodeURIComponent(
        careToken
      )}`
    );

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          alert?: CaregiverAlert;
          summary?: CarePublicSummary;
          hybrid?: HybridCompanionState;
        };
        if (msg.summary) {
          setPublicSummary(msg.summary);
        }
        if (msg.hybrid) {
          setHybridState(msg.hybrid);
        }
        if (msg.type === "care_alert" && msg.alert) {
          handleCareAlert(msg.alert);
        } else if (msg.type === "profile_switched") {
          setLiveAlert(null);
          void fetchVault();
        } else if (
          msg.type === "care_profile_updated" ||
          msg.type === "care_session_updated" ||
          msg.type === "care_routine_updated" ||
          msg.type === "care_summary_updated" ||
          msg.type === "care_memory_updated" ||
          msg.type === "care_factcheck_updated" ||
          msg.type === "care_eval_updated" ||
          msg.type === "esp32_status"
        ) {
          void fetchVault();
        }
      } catch {
        // ignore
      }
    };

    return () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }, [careToken, fetchVault, handleCareAlert]);

  const handleUnlockSuccess = useCallback(
    (token: string) => {
      careTokenRef.current = token;
      setCareToken(token);
      try {
        window.localStorage.setItem(CARE_TOKEN_STORAGE_KEY, token);
      } catch {
        // ignore
      }
      void fetchPublicSummaryAndAuth();
      void fetchVault();
      setActiveView("caregiver");
    },
    [fetchPublicSummaryAndAuth, fetchVault]
  );

  const handleLockVault = useCallback(() => {
    careTokenRef.current = null;
    setCareToken(null);
    setVault(null);
    try {
      window.localStorage.removeItem(CARE_TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
    setActiveView("home");
  }, []);

  const handleToggleVaultLock = useCallback(() => {
    if (careToken) {
      handleLockVault();
    } else {
      setActiveView("passcode");
    }
  }, [careToken, handleLockVault]);

  const handleLanguageChange = useCallback(
    (nextLang: SpokenLanguage) => {
      if (nextLang === language) return;
      setLanguage(nextLang);
      if (
        voice.status === "connecting" ||
        voice.status === "listening" ||
        voice.status === "speaking"
      ) {
        void voice.startSession(nextLang, false);
      }
    },
    [language, voice]
  );

  const handleSwitchProfile = useCallback(
    async (profileId: string) => {
      if (!profileId || switchingProfile) return;
      if (publicSummary?.activeProfileId === profileId) return;
      setSwitchingProfile(true);
      try {
        if (voice.status !== "idle") {
          voice.stopSession();
        }
        setLiveAlert(null);
        stopWebSiren();
        const res = await fetch("/api/care/profiles/switch", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ profileId }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            summary?: CarePublicSummary;
          };
          if (data.summary) {
            setPublicSummary(data.summary);
          } else {
            await fetchPublicSummaryAndAuth();
          }
          if (careTokenRef.current) {
            await fetchVault();
          }
        }
      } catch {
        // ignore
      } finally {
        setSwitchingProfile(false);
      }
    },
    [
      fetchPublicSummaryAndAuth,
      fetchVault,
      publicSummary?.activeProfileId,
      stopWebSiren,
      switchingProfile,
      voice,
    ]
  );

  const activeAlertsCount = publicSummary?.activeAlertsCount ?? alertList.length;
  const deviceOnline =
    (hybridState?.esp32OnlineCount ?? publicSummary?.esp32OnlineCount ?? 0) > 0;
  const hasHardwareMic = (hybridState?.esp32MicOnlineCount ?? 0) > 0;
  const hardwareConversationActive = Boolean(hybridState?.conversationActive);

  // Ensure speaker target automatically defaults to NOLANCane (esp32_only) whenever online
  useEffect(() => {
    const onlineCount = hybridState?.esp32OnlineCount ?? publicSummary?.esp32OnlineCount;
    if (typeof onlineCount !== "number") return;
    applyHybridRef.current({
      hybrid: hybridState ?? {
        esp32OnlineCount: onlineCount,
        esp32MicOnlineCount: publicSummary?.esp32MicOnlineCount ?? 0,
        connectedDevices: [],
        conversationActive: false,
        webMicClientsCount: 0,
        lastButtonEventAt: null,
        lastCueText: null,
      },
    });
  }, [
    hybridState,
    publicSummary?.esp32MicOnlineCount,
    publicSummary?.esp32OnlineCount,
  ]);

  const triggerHardwareHybridControl = useCallback(
    async (action: "start" | "stop") => {
      try {
        const res = await fetch("/api/care/hybrid/control", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({
            action,
            language,
            playBrowserWav:
              voice.speakerTarget === "both" ||
              voice.speakerTarget === "browser_only"
                ? true
                : !deviceOnline && !hasHardwareMic,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { hybrid?: HybridCompanionState };
          if (data.hybrid) setHybridState(data.hybrid);
        }
      } catch {
        // ignore
      }
    },
    [deviceOnline, hasHardwareMic, language, voice.speakerTarget]
  );

  const sendHardwareTextMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      try {
        await fetch("/api/care/hybrid/send-text", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          body: JSON.stringify({ text: trimmed, language }),
        });
      } catch {
        // ignore
      }
    },
    [language]
  );

  const handleHomeStartSession = useCallback(() => {
    if (hasHardwareMic) {
      void triggerHardwareHybridControl("start");
      return;
    }
    void voice.startSession(language, true);
  }, [hasHardwareMic, language, triggerHardwareHybridControl, voice]);

  const handleHomeStopSession = useCallback(() => {
    if (voice.status !== "idle") {
      voice.stopSession();
    }
    if (hasHardwareMic || hardwareConversationActive) {
      void triggerHardwareHybridControl("stop");
    }
  }, [hardwareConversationActive, hasHardwareMic, triggerHardwareHybridControl, voice]);

  // Handle test SOS trigger
  const handleTriggerTestSos = useCallback(async () => {
    try {
      const res = await fetch("/api/care/sos-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      if (res.ok) {
        startWebSiren();
        const testAlert: CaregiverAlert = {
          id: `sos-test-${Date.now()}`,
          category: "sos_button",
          severity: "critical",
          source: "esp32",
          timestamp: Date.now(),
          summary: isEn
            ? "EMERGENCY SOS: Physical cane button pressed (Test Mode)"
            : "แจ้งเตือนฉุกเฉิน SOS: ผู้สูงอายุกดปุ่มขอความช่วยเหลือบนไม้เท้า (ทดสอบระบบ)",
          excerpt: isEn ? "Living room zone alert triggered." : "ตำแหน่งห้องนั่งเล่น",
          acknowledged: false,
        };
        handleCareAlert(testAlert);
      }
    } catch {
      // Fallback local test
      startWebSiren();
      const testAlert: CaregiverAlert = {
        id: `sos-test-${Date.now()}`,
        category: "sos_button",
        severity: "critical",
        source: "esp32",
        timestamp: Date.now(),
        summary: isEn
          ? "EMERGENCY SOS: Physical cane button pressed (Test Mode)"
          : "แจ้งเตือนฉุกเฉิน SOS: ผู้สูงอายุกดปุ่มขอความช่วยเหลือบนไม้เท้า (ทดสอบระบบ)",
        excerpt: isEn ? "Living room zone alert triggered." : "ตำแหน่งห้องนั่งเล่น",
        acknowledged: false,
      };
      handleCareAlert(testAlert);
    }
  }, [handleCareAlert, isEn, startWebSiren]);

  const greetingName =
    vault?.profile?.nickname ||
    publicSummary?.patientLabel ||
    (isEn ? "Grandma" : "คุณยาย");
  const isVoiceActive =
    voice.status === "connecting" ||
    voice.status === "listening" ||
    voice.status === "speaking" ||
    (hasHardwareMic && hardwareConversationActive);
  const isVoiceLive =
    voice.status === "listening" ||
    voice.status === "speaking" ||
    (hasHardwareMic && hardwareConversationActive);

  const handleUnifiedSendText = (txt: string) => {
    if (hasHardwareMic && voice.status === "idle") {
      void sendHardwareTextMessage(txt);
    } else {
      voice.sendTextMessage(txt);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#1B2A6B] dark:bg-[#0C1229] text-[#111827] dark:text-white flex flex-col font-sans">
        {/* Launch Loading Screen matching Loading_Screen_a04cca8b.png */}
        <AnimatePresence>
          {showLaunchSkeleton && (
            <SuperAppSkeleton fullscreen appLogoUrl={appLogoUrl} />
          )}
        </AnimatePresence>

        {/* Settings Popover (anchored top-right, matching 7_03e9c80f.png) */}
        <SettingsPopup
          isOpen={isSettingsPopupOpen}
          onClose={() => setIsSettingsPopupOpen(false)}
          language={language}
          deviceOnline={deviceOnline}
          hasCareToken={Boolean(careToken)}
          onToggleProfileLock={handleToggleVaultLock}
          onOpenAllSettings={() => setActiveView("settings")}
        />

        {/* Fullscreen Settings Screen */}
        {!showLaunchSkeleton && activeView === "settings" && (
          <SettingsScreen
            language={language}
            onChangeLanguage={handleLanguageChange}
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            hasCareToken={Boolean(careToken)}
            activeProfileName={greetingName}
            onToggleProfileLock={handleToggleVaultLock}
            onBack={() => setActiveView("home")}
          />
        )}

        {/* Fullscreen Notifications Screen */}
        {!showLaunchSkeleton && activeView === "inbox" && (
          <SuperAppInbox
            language={language}
            alerts={alertList}
            onTriggerTestSos={handleTriggerTestSos}
            onClearAlerts={() => setAlertList([])}
            sirenPlaying={sirenPlaying}
            onStopSiren={stopWebSiren}
            onBack={() => setActiveView("home")}
            isLive={isVoiceLive}
            isActive={isVoiceActive}
            onStartSession={handleHomeStartSession}
            onStopSession={handleHomeStopSession}
            onSendText={handleUnifiedSendText}
          />
        )}

        {/* Main Header + Views (Home / Passcode / Caregiver Carousel) */}
        {!showLaunchSkeleton &&
          activeView !== "settings" &&
          activeView !== "inbox" && (
            <div className="min-h-screen flex flex-col bg-[#1B2A6B] dark:bg-[#0C1229]">
              <SuperAppHeader
                greetingName={greetingName}
                language={language}
                unreadAlertsCount={activeAlertsCount}
                onOpenInbox={() => setActiveView("inbox")}
                onOpenSettingsPopup={() => setIsSettingsPopupOpen(true)}
                hasCareToken={Boolean(careToken)}
                onToggleVaultLock={handleToggleVaultLock}
                onLogoClick={() => setActiveView("home")}
              />

              {/* Urgent Live SOS Banner (only appears on live alert) */}
              <AnimatePresence>
                {liveAlert && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="max-w-5xl w-full mx-auto px-4 sm:px-6 pb-3"
                  >
                    <div className="bg-[#DC2626] text-white rounded-[18px] p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <p className="text-[13px] font-normal truncate">
                          {liveAlert.summary}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {sirenPlaying && (
                          <button
                            type="button"
                            onClick={stopWebSiren}
                            aria-label={isEn ? "Mute" : "ปิดเสียง"}
                            className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center cursor-pointer"
                          >
                            <VolumeX className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            stopWebSiren();
                            setLiveAlert(null);
                          }}
                          aria-label={isEn ? "Dismiss" : "ปิด"}
                          className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* View 1: Home Conversation Sheet (matching 2_7cd94956.png) */}
              {activeView === "home" && (
                <HomeConversationSheet
                  language={language}
                  status={voice.status}
                  isLive={isVoiceLive}
                  isActive={isVoiceActive}
                  isThinking={voice.isThinking}
                  transcript={voice.transcript}
                  errorMessage={voice.errorMessage}
                  onStartSession={handleHomeStartSession}
                  onStopSession={handleHomeStopSession}
                  onSendText={handleUnifiedSendText}
                  onPullDownPasscode={() => {
                    if (careToken) {
                      setActiveView("caregiver");
                    } else {
                      setActiveView("passcode");
                    }
                  }}
                />
              )}

              {/* View 2: Caregiver Passcode Keypad (matching 3_91df2ea3.png) */}
              {activeView === "passcode" && (
                <CaregiverPasscodeScreen
                  language={language}
                  passcodeConfigured={passcodeConfigured}
                  passcodeSource={passcodeSource}
                  onUnlockSuccess={handleUnlockSuccess}
                  onBackHome={() => setActiveView("home")}
                />
              )}

              {/* View 3: 3-Page Merged Caregiver Carousel (matching 4_cdbba7bb.png) */}
              {activeView === "caregiver" && (
                <Suspense
                  fallback={
                    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-4">
                      <SuperAppSkeleton />
                    </div>
                  }
                >
                  <CaregiverCarouselView
                    language={language}
                    careToken={careToken}
                    passcodeConfigured={passcodeConfigured}
                    passcodeSource={passcodeSource}
                    vault={vault}
                    loadingVault={loadingVault}
                    deviceOnline={deviceOnline}
                    hasHardwareMic={hasHardwareMic}
                    speakerTarget={voice.speakerTarget}
                    onChangeSpeakerTarget={(target) => voice.setSpeakerTarget(target, true)}
                    onUnlockSuccess={handleUnlockSuccess}
                    onAuthFetch={authFetch}
                    onRefreshVault={fetchVault}
                    onRefreshSummary={fetchPublicSummaryAndAuth}
                    onSwitchProfile={handleSwitchProfile}
                    onBackHome={() => setActiveView("home")}
                  />
                </Suspense>
              )}
            </div>
          )}
      </div>
    </MotionConfig>
  );
}
