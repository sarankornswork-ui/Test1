import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MoodTrendChart } from "./MoodTrendChart";
import { CaregiverDisclosureCard } from "./CaregiverDisclosureCard";
import type { CareVaultSnapshot, SpokenLanguage } from "../types/assistant";

interface CaregiverDailyPageProps {
  language: SpokenLanguage;
  vault: CareVaultSnapshot;
  onAuthFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onRefreshVault: () => Promise<void>;
  onRefreshSummary: () => Promise<void>;
  advancedLogsContent: React.ReactNode;
}

const ALERT_LABEL_TH: Record<string, string> = {
  medical: "อาการทางกาย",
  disorientation: "สับสน/หลงทาง",
  scam_risk: "เสี่ยงมิจฉาชีพ",
  home_safety: "ความปลอดภัยในบ้าน",
  sos_button: "ปุ่มฉุกเฉิน SOS",
};

const ALERT_LABEL_EN: Record<string, string> = {
  medical: "Medical",
  disorientation: "Disorientation",
  scam_risk: "Scam Risk",
  home_safety: "Home Safety",
  sos_button: "SOS Button",
};

function getBangkokDateKey(ts: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ts));
}

function formatTime(ts: number, isEn: boolean): string {
  return new Intl.DateTimeFormat(isEn ? "en-US" : "th-TH", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export const CaregiverDailyPage: React.FC<CaregiverDailyPageProps> = ({
  language,
  vault,
  onAuthFetch,
  onRefreshVault,
  onRefreshSummary,
  advancedLogsContent,
}) => {
  const isEn = language === "en";
  const [refreshingSummary, setRefreshingSummary] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllSessions, setShowAllSessions] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);

  const patientName =
    [vault.profile.honorific, vault.profile.nickname || vault.profile.fullName]
      .filter(Boolean)
      .join(" ")
      .trim() || (isEn ? "Elder" : "ผู้สูงอายุ");

  const todayIso = getBangkokDateKey(Date.now());
  const latestSummary = useMemo(() => {
    const sorted = [...vault.dailySummaries].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    return sorted[0] || null;
  }, [vault.dailySummaries]);

  const routinesDoneToday = useMemo(
    () => vault.routines.filter((r) => r.lastCompletedDate === todayIso).length,
    [todayIso, vault.routines]
  );

  const pendingAlerts = useMemo(
    () =>
      vault.alerts
        .filter((a) => !a.acknowledged)
        .sort((a, b) => b.timestamp - a.timestamp),
    [vault.alerts]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...vault.sessions]
      .sort((a, b) => b.startedAt - a.startedAt)
      .filter((s) => {
        if (!q) return true;
        return s.messages.some((m) => m.text.toLowerCase().includes(q));
      });
  }, [searchQuery, vault.sessions]);

  const visibleSessions = showAllSessions
    ? filteredSessions
    : filteredSessions.slice(0, 5);

  const handleRefreshSummary = async () => {
    if (refreshingSummary) return;
    setRefreshingSummary(true);
    try {
      await onAuthFetch("/api/care/daily-summaries/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      await Promise.all([onRefreshVault(), onRefreshSummary()]);
    } finally {
      setRefreshingSummary(false);
    }
  };

  const handleAckAlert = async (alertId: string) => {
    setBusyAlertId(alertId);
    try {
      await onAuthFetch(`/api/care/alerts/${encodeURIComponent(alertId)}/ack`, {
        method: "POST",
      });
      await Promise.all([onRefreshVault(), onRefreshSummary()]);
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    setBusyAlertId(alertId);
    try {
      await onAuthFetch(`/api/care/alerts/${encodeURIComponent(alertId)}`, {
        method: "DELETE",
      });
      await Promise.all([onRefreshVault(), onRefreshSummary()]);
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setBusySessionId(sessionId);
    try {
      await onAuthFetch(`/api/care/sessions/${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      if (expandedSessionId === sessionId) setExpandedSessionId(null);
      await onRefreshVault();
    } finally {
      setBusySessionId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tier 1: Command Hero — Instant Daily Snapshot */}
      <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[12px] font-normal text-[#0066FF] dark:text-[#60A5FA]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
              <span className="truncate">
                {latestSummary?.thaiDateLabel ||
                  (isEn ? `Today · ${patientName}` : `วันนี้ · ${patientName}`)}
              </span>
            </div>
            <h2 className="text-[19px] sm:text-[21px] font-medium text-[#111827] dark:text-white leading-snug">
              {isEn ? "Daily Summary" : "สรุปประจำวัน"}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void handleRefreshSummary()}
            disabled={refreshingSummary}
            className="min-h-[40px] px-3.5 rounded-full bg-[#F1F5F9] dark:bg-white/10 hover:bg-[#E2E8F0] dark:hover:bg-white/15 text-[13px] font-normal text-[#1B2A6B] dark:text-white inline-flex items-center gap-1.5 shrink-0 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshingSummary ? "animate-spin" : ""}`}
              strokeWidth={1.8}
            />
            <span>{isEn ? "Refresh" : "อัปเดต"}</span>
          </button>
        </div>

        <p className="text-[14px] sm:text-[15px] font-normal text-[#374151] dark:text-white/85 leading-relaxed max-w-[68ch]">
          {latestSummary?.summaryText ||
            (isEn
              ? "No conversations recorded today yet. Daily highlights will appear automatically once a chat begins."
              : "ยังไม่มีสรุปบทสนทนาของวันนี้ เมื่อเริ่มพูดคุยกับระบบ สรุปสั้นๆ จะแสดงที่นี่อัตโนมัติ")}
        </p>

        {/* Quiet 3-KPI strip with hairline divider (zero pill clutter) */}
        <div className="pt-4 border-t border-[#F1F5F9] dark:border-white/10 grid grid-cols-3 gap-3 sm:gap-6">
          <div>
            <p className="text-[11px] sm:text-[12px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Mood" : "อารมณ์ล่าสุด"}
            </p>
            <p className="text-[16px] sm:text-[18px] font-medium text-[#111827] dark:text-white tabular-nums mt-0.5 truncate">
              {latestSummary
                ? `${latestSummary.moodScore}/5`
                : "-"}
            </p>
            {latestSummary?.moodLabel && (
              <p className="text-[11px] font-normal text-[#0066FF] dark:text-[#60A5FA] truncate">
                {latestSummary.moodLabel}
              </p>
            )}
          </div>

          <div>
            <p className="text-[11px] sm:text-[12px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Routines" : "กิจวัตรวันนี้"}
            </p>
            <p className="text-[16px] sm:text-[18px] font-medium text-[#111827] dark:text-white tabular-nums mt-0.5">
              {routinesDoneToday}/{vault.routines.length}
            </p>
          </div>

          <div>
            <p className="text-[11px] sm:text-[12px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Pending Alerts" : "แจ้งเตือนค้าง"}
            </p>
            <p
              className={`text-[16px] sm:text-[18px] font-medium tabular-nums mt-0.5 ${
                pendingAlerts.length > 0
                  ? "text-[#DC2626] dark:text-[#F87171]"
                  : "text-[#059669] dark:text-[#34D399]"
              }`}
            >
              {pendingAlerts.length}
            </p>
          </div>
        </div>
      </section>

      {/* Tier 2: Operational Bento Row (1-col Mobile, 2-col Laptop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 min-w-0">
          <MoodTrendChart
            summaries={vault.dailySummaries}
            language={language}
            patientName={patientName}
          />
        </div>

        <section className="lg:col-span-5 bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
              {isEn ? "Alerts" : "การแจ้งเตือน"}
            </h2>
            <span className="text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums">
              {pendingAlerts.length} {isEn ? "open" : "รายการ"}
            </span>
          </div>

          {pendingAlerts.length === 0 ? (
            <div className="flex-1 min-h-[160px] rounded-2xl bg-[#F8FAFC] dark:bg-white/5 flex flex-col items-center justify-center text-center px-4 gap-2">
              <ShieldCheck
                className="w-6 h-6 text-[#059669] dark:text-[#34D399]"
                strokeWidth={1.6}
              />
              <p className="text-[13px] font-normal text-[#4B5563] dark:text-white/75">
                {isEn
                  ? "No pending alerts. Everything looks calm."
                  : "ไม่มีแจ้งเตือนค้าง ทุกอย่างเรียบร้อยดี"}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-white/10 -mx-1">
              {pendingAlerts.slice(0, 4).map((alert) => {
                const isCritical = alert.severity === "critical";
                const categoryLabel = isEn
                  ? ALERT_LABEL_EN[alert.category] || alert.category
                  : ALERT_LABEL_TH[alert.category] || alert.category;
                return (
                  <div key={alert.id} className="py-3 px-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p
                          className={`text-[12px] font-medium inline-flex items-center gap-1 ${
                            isCritical
                              ? "text-[#DC2626] dark:text-[#F87171]"
                              : "text-[#D97706] dark:text-[#FBBF24]"
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                          <span>{categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-normal text-[#6B7280] dark:text-white/55">
                            {formatTime(alert.timestamp, isEn)}
                          </span>
                        </p>
                        <p className="text-[13px] font-normal text-[#1F2937] dark:text-white/90 leading-snug">
                          {alert.summary}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyAlertId === alert.id}
                        onClick={() => void handleAckAlert(alert.id)}
                        className="min-h-[34px] px-3 rounded-full bg-[#EFF6FF] dark:bg-[#0066FF]/20 text-[#0066FF] dark:text-[#60A5FA] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-85 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                        <span>{isEn ? "Acknowledge" : "รับทราบ"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAlertId === alert.id}
                        onClick={() => void handleDeleteAlert(alert.id)}
                        aria-label={isEn ? "Delete alert" : "ลบแจ้งเตือน"}
                        className="min-h-[34px] w-[34px] rounded-full bg-[#F8FAFC] dark:bg-white/10 text-[#6B7280] dark:text-white/60 hover:text-[#DC2626] flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Tier 2B: Recent Conversations (Clean Scannable Feed) */}
      <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
              {isEn ? "Recent Conversations" : "บทสนทนาล่าสุด"}
            </h2>
            <span className="text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums">
              {filteredSessions.length}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? "Search messages..." : "ค้นหาข้อความ..."}
              className="w-full h-10 pl-9 pr-3.5 rounded-full bg-[#F3F4F6] dark:bg-[#24305C] text-[13px] font-normal text-[#111827] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#0066FF]/40"
            />
          </div>
        </div>

        {visibleSessions.length === 0 ? (
          <div className="py-10 text-center text-[13px] font-normal text-[#6B7280] dark:text-white/60">
            {searchQuery.trim()
              ? isEn
                ? "No matching conversations."
                : "ไม่พบบทสนทนาที่ตรงกับคำค้นหา"
              : isEn
                ? "No conversations yet."
                : "ยังไม่มีประวัติบทสนทนา"}
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9] dark:divide-white/10">
            {visibleSessions.map((sess) => {
              const expanded = expandedSessionId === sess.id;
              const firstMsg = sess.messages[0]?.text || "";
              const dateLabel = getBangkokDateKey(
                sess.messages[0]?.timestamp || sess.startedAt
              );
              const timeLabel = formatTime(
                sess.messages[0]?.timestamp || sess.startedAt,
                isEn
              );
              const channelLabel =
                sess.source === "esp32"
                  ? "NOLANCane"
                  : isEn
                    ? "App"
                    : "แอป";

              return (
                <div key={sess.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSessionId(expanded ? null : sess.id)
                      }
                      className="flex-1 min-w-0 text-left space-y-1 cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums">
                        <span>{dateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{timeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{channelLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {sess.messages.length} {isEn ? "msgs" : "ข้อความ"}
                        </span>
                      </div>
                      <p className="text-[14px] font-normal text-[#1F2937] dark:text-white/90 truncate group-hover:text-[#0066FF] dark:group-hover:text-[#60A5FA] transition-colors">
                        {firstMsg || (isEn ? "Empty session" : "ไม่มีข้อความ")}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSessionId(expanded ? null : sess.id)
                        }
                        aria-label={expanded ? "ซ่อน" : "ดู"}
                        className="w-8 h-8 rounded-full hover:bg-[#F3F4F6] dark:hover:bg-white/10 text-[#6B7280] dark:text-white/60 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            expanded ? "rotate-180" : ""
                          }`}
                          strokeWidth={1.8}
                        />
                      </button>
                      <button
                        type="button"
                        disabled={busySessionId === sess.id}
                        onClick={() => void handleDeleteSession(sess.id)}
                        aria-label={isEn ? "Delete conversation" : "ลบบทสนทนา"}
                        className="w-8 h-8 rounded-full hover:bg-red-50 dark:hover:bg-red-500/15 text-[#9CA3AF] hover:text-[#DC2626] flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-3 p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-white/5 space-y-2.5">
                      {sess.messages.map((m) => (
                        <div key={m.id} className="space-y-0.5">
                          <p className="text-[11px] font-medium text-[#6B7280] dark:text-white/55">
                            {m.role === "user"
                              ? patientName
                              : "NOLANCane"}
                            <span className="font-normal ml-1.5 tabular-nums">
                              {formatTime(m.timestamp, isEn)}
                            </span>
                          </p>
                          <p className="text-[13px] font-normal text-[#1F2937] dark:text-white/85 leading-relaxed">
                            {m.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {filteredSessions.length > 5 && (
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllSessions((prev) => !prev)}
              className="min-h-[38px] px-4 rounded-full bg-[#F3F4F6] dark:bg-white/10 hover:bg-[#E5E7EB] dark:hover:bg-white/15 text-[13px] font-normal text-[#1B2A6B] dark:text-white cursor-pointer transition"
            >
              {showAllSessions
                ? isEn
                  ? "Show fewer"
                  : "แสดงน้อยลง"
                : isEn
                  ? `Show all ${filteredSessions.length}`
                  : `ดูทั้งหมด ${filteredSessions.length} รายการ`}
            </button>
          </div>
        )}
      </section>

      {/* Tier 3: Exploratory Tools (Collapsed by Default — Zero Clutter) */}
      <CaregiverDisclosureCard
        title={isEn ? "More Records & Backup" : "เครื่องมือเพิ่มเติมและสำรองข้อมูล"}
        subtitle={
          isEn
            ? "Memory check-ins, fact-check history, and JSON backup"
            : "แบบทดสอบความจำ ประวัติตรวจข่าว และการสำรองข้อมูล"
        }
        icon={<MessageSquareText className="w-4 h-4" strokeWidth={1.8} />}
        meta={`${vault.factCheckHistory?.length || 0} · ${vault.workingMemoryRecords?.length || 0}`}
      >
        <div className="pt-3">{advancedLogsContent}</div>
      </CaregiverDisclosureCard>
    </div>
  );
};
