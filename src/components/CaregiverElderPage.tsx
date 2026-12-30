import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  Check,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
import { CaregiverDisclosureCard } from "./CaregiverDisclosureCard";
import type {
  AiPersonalityPreset,
  CareVaultSnapshot,
  PatientProfile,
  RoutineCategory,
  SpokenLanguage,
} from "../types/assistant";

interface CaregiverElderPageProps {
  language: SpokenLanguage;
  vault: CareVaultSnapshot;
  onAuthFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onRefreshVault: () => Promise<void>;
  onRefreshSummary: () => Promise<void>;
  onSwitchProfile?: (profileId: string) => Promise<void> | void;
}

const PERSONA_OPTIONS: Array<{
  id: AiPersonalityPreset;
  thTitle: string;
  enTitle: string;
  thHint: string;
  enHint: string;
  defaultRoleTh: string;
}> = [
  {
    id: "warm_gentle",
    thTitle: "อบอุ่น อ่อนโยน",
    enTitle: "Warm & Gentle",
    thHint: "พูดช้า ชัด ใจเย็นเหมือนลูกหลาน",
    enHint: "Slow, gentle, comforting tone",
    defaultRoleTh: "น้องอุ่นใจ",
  },
  {
    id: "cheerful_humorous",
    thTitle: "ร่าเริง อารมณ์ดี",
    enTitle: "Cheerful",
    thHint: "สดใส ชวนยิ้ม เล่นเกมคำศัพท์เบาๆ",
    enHint: "Upbeat with light humor",
    defaultRoleTh: "น้องอารมณ์ดี",
  },
  {
    id: "calm_storyteller",
    thTitle: "สุขุม นักเล่าเรื่อง",
    enTitle: "Storyteller",
    thHint: "สงบ นุ่มนวล เหมาะรำลึกความหลัง",
    enHint: "Calm reminiscence pace",
    defaultRoleTh: "คุณเล่าเรื่อง",
  },
  {
    id: "energetic_coach",
    thTitle: "กระฉับกระเฉง",
    enTitle: "Active Coach",
    thHint: "ชวนทำกิจวัตรและฝึกจำอย่างมีพลัง",
    enHint: "Motivating daily companion",
    defaultRoleTh: "โค้ชอุ่นใจ",
  },
  {
    id: "custom",
    thTitle: "กำหนดเอง",
    enTitle: "Custom",
    thHint: "ตามคำสั่งเพิ่มเติมด้านล่าง",
    enHint: "Uses custom instructions",
    defaultRoleTh: "เพื่อนคู่ใจ",
  },
];

const CATEGORY_TH: Record<RoutineCategory, string> = {
  medication: "ทานยา",
  hydration: "ดื่มน้ำ",
  meal: "อาหาร",
  safety: "ความปลอดภัย",
  activity: "กิจกรรม",
};

const CATEGORY_EN: Record<RoutineCategory, string> = {
  medication: "Medication",
  hydration: "Hydration",
  meal: "Meal",
  safety: "Safety",
  activity: "Activity",
};

function getTodayIsoBangkok(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const INPUT_CLASS =
  "w-full h-11 px-3.5 rounded-2xl bg-[#F3F4F6] dark:bg-[#24305C] text-[14px] font-normal text-[#111827] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#0066FF]/40";

const TEXTAREA_CLASS =
  "w-full p-3.5 rounded-2xl bg-[#F3F4F6] dark:bg-[#24305C] text-[14px] font-normal text-[#111827] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#0066FF]/40 leading-relaxed";

const LABEL_CLASS =
  "block text-[12px] font-normal text-[#4B5563] dark:text-white/70 mb-1.5";

export const CaregiverElderPage: React.FC<CaregiverElderPageProps> = ({
  language,
  vault,
  onAuthFetch,
  onRefreshVault,
  onRefreshSummary,
  onSwitchProfile,
}) => {
  const isEn = language === "en";
  const todayIso = getTodayIsoBangkok();

  const [draft, setDraft] = useState<PatientProfile>(vault.profile);
  const [deceasedText, setDeceasedText] = useState(
    (vault.profile.deceasedLovedOnes || []).join(", ")
  );
  const [sensitiveText, setSensitiveText] = useState(
    (vault.profile.sensitiveTopicsToAvoid || []).join(", ")
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [testingWebhook, setTestingWebhook] = useState(false);

  // Create profile state
  const [showCreateProfile, setShowCreateProfile] = useState(false);
  const [newNickname, setNewNickname] = useState("");
  const [newHonorific, setNewHonorific] = useState("คุณ");
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  // Routines state
  const [showAddRoutine, setShowAddRoutine] = useState(false);
  const [rtTime, setRtTime] = useState("08:00");
  const [rtCategory, setRtCategory] = useState<RoutineCategory>("medication");
  const [rtTitle, setRtTitle] = useState("");
  const [rtDetails, setRtDetails] = useState("");
  const [savingRoutine, setSavingRoutine] = useState(false);

  useEffect(() => {
    setDraft(vault.profile);
    setDeceasedText((vault.profile.deceasedLovedOnes || []).join(", "));
    setSensitiveText((vault.profile.sensitiveTopicsToAvoid || []).join(", "));
  }, [vault.activeProfileId, vault.profile]);

  const handleSaveProfile = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      const res = await onAuthFetch("/api/care/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          careMode: "alzheimer_care",
          deceasedLovedOnes: deceasedText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          sensitiveTopicsToAvoid: sensitiveText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({
          type: "err",
          text: data.error || (isEn ? "Could not save." : "บันทึกไม่สำเร็จ"),
        });
        return;
      }
      await Promise.all([onRefreshVault(), onRefreshSummary()]);
      setFeedback({
        type: "ok",
        text: isEn ? "Saved successfully." : "บันทึกข้อมูลเรียบร้อยแล้ว",
      });
    } catch {
      setFeedback({
        type: "err",
        text: isEn ? "Connection error." : "เชื่อมต่อไม่สำเร็จ",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTestWebhook = async () => {
    setTestingWebhook(true);
    setFeedback(null);
    try {
      const res = await onAuthFetch("/api/care/webhook/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      setFeedback({
        type: res.ok && data.ok ? "ok" : "err",
        text:
          res.ok && data.ok
            ? isEn
              ? "Test alert sent."
              : "ส่งสัญญาณทดสอบแล้ว"
            : data.error || (isEn ? "Save URL before testing." : "กรุณาบันทึก URL ก่อนทดสอบ"),
      });
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleSwitch = async (profileId: string) => {
    if (!profileId || profileId === vault.activeProfileId || switchingId) return;
    setSwitchingId(profileId);
    try {
      if (onSwitchProfile) {
        await onSwitchProfile(profileId);
      }
    } finally {
      setSwitchingId(null);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNickname.trim()) return;
    setCreatingProfile(true);
    setFeedback(null);
    try {
      const res = await onAuthFetch("/api/care/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          honorific: newHonorific.trim() || "คุณ",
          nickname: newNickname.trim(),
          fullName: newNickname.trim(),
          aiPersonalityPreset: "warm_gentle",
          aiVoiceRoleLabel: "น้องอุ่นใจ",
          includeDefaultRoutines: true,
        }),
      });
      if (res.ok) {
        setNewNickname("");
        setShowCreateProfile(false);
        await Promise.all([onRefreshVault(), onRefreshSummary()]);
        setFeedback({
          type: "ok",
          text: isEn ? "Profile created." : "สร้างโปรไฟล์ใหม่เรียบร้อยแล้ว",
        });
      }
    } finally {
      setCreatingProfile(false);
    }
  };

  const handleAddRoutine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rtTitle.trim()) return;
    setSavingRoutine(true);
    try {
      const res = await onAuthFetch("/api/care/routines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          time: rtTime,
          category: rtCategory,
          title: rtTitle.trim(),
          details: rtDetails.trim(),
        }),
      });
      if (res.ok) {
        setRtTitle("");
        setRtDetails("");
        setShowAddRoutine(false);
        await Promise.all([onRefreshVault(), onRefreshSummary()]);
      }
    } finally {
      setSavingRoutine(false);
    }
  };

  const handleCheckIn = async (id: string, completed: boolean) => {
    await onAuthFetch(`/api/care/routines/${encodeURIComponent(id)}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    await Promise.all([onRefreshVault(), onRefreshSummary()]);
  };

  const handleDeleteRoutine = async (id: string) => {
    await onAuthFetch(`/api/care/routines/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await Promise.all([onRefreshVault(), onRefreshSummary()]);
  };

  const profiles = vault.profiles || [];

  return (
    <form onSubmit={handleSaveProfile} className="space-y-4">
      {/* Compact Profile Switcher + Primary Save Action */}
      <section className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {profiles.map((p) => {
            const active = p.id === vault.activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                disabled={Boolean(switchingId)}
                onClick={() => void handleSwitch(p.id)}
                className={`min-h-[38px] px-4 rounded-full text-[13px] font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-white text-[#0066FF] shadow-sm"
                    : "bg-white/12 text-white/85 hover:bg-white/20"
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowCreateProfile((prev) => !prev)}
            aria-label={isEn ? "Add profile" : "เพิ่มโปรไฟล์"}
            className="min-h-[38px] px-3 rounded-full bg-white/12 hover:bg-white/20 text-white text-[13px] font-normal inline-flex items-center gap-1 cursor-pointer transition"
          >
            <UserPlus className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span className="hidden sm:inline">{isEn ? "New" : "เพิ่ม"}</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="min-h-[40px] px-5 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-[14px] font-medium cursor-pointer transition disabled:opacity-60 shrink-0 shadow-sm"
        >
          {savingProfile
            ? isEn
              ? "Saving..."
              : "กำลังบันทึก..."
            : isEn
              ? "Save"
              : "บันทึกข้อมูล"}
        </button>
      </section>

      {showCreateProfile && (
        <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-4 sm:p-5 shadow-[0_2px_14px_rgba(11,18,52,0.08)]">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newHonorific}
              onChange={(e) => setNewHonorific(e.target.value)}
              placeholder={isEn ? "Title (e.g. Grandma)" : "คำเรียก (เช่น คุณตา)"}
              className={`${INPUT_CLASS} sm:w-36`}
            />
            <input
              type="text"
              value={newNickname}
              onChange={(e) => setNewNickname(e.target.value)}
              placeholder={isEn ? "Name" : "ชื่อเล่นผู้สูงอายุ"}
              className={`${INPUT_CLASS} flex-1`}
            />
            <button
              type="button"
              disabled={creatingProfile || !newNickname.trim()}
              onClick={(e) => void handleCreateProfile(e)}
              className="min-h-[44px] px-5 rounded-2xl bg-[#1B2A6B] dark:bg-[#0066FF] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isEn ? "Create" : "สร้าง"}
            </button>
          </div>
        </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-2xl text-[13px] font-normal ${
            feedback.type === "ok"
              ? "bg-emerald-500/15 text-emerald-100"
              : "bg-red-500/20 text-red-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Tier 2: Elder Profile + AI Persona DIRECTLY on the first screen (side-by-side on iPad/Laptop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Card 1: ข้อมูลผู้สูงอายุ */}
        <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#0066FF]/20 text-[#0066FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <UserRound className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
              {isEn ? "Elder Profile" : "ข้อมูลผู้สูงอายุ"}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>{isEn ? "Honorific" : "คำเรียก"}</label>
              <input
                type="text"
                value={draft.honorific}
                onChange={(e) => setDraft({ ...draft, honorific: e.target.value })}
                placeholder="คุณยาย"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>{isEn ? "Nickname" : "ชื่อเล่น"}</label>
              <input
                type="text"
                value={draft.nickname}
                onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
                placeholder="ยายสมศรี"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className={LABEL_CLASS}>{isEn ? "Full Name" : "ชื่อ-นามสกุล"}</label>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>{isEn ? "Age" : "อายุ"}</label>
              <input
                type="number"
                min={1}
                max={130}
                value={draft.age ?? ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    age: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>{isEn ? "Home Cue" : "สถานที่ประจำ"}</label>
              <input
                type="text"
                value={draft.homeLocationCue}
                onChange={(e) => setDraft({ ...draft, homeLocationCue: e.target.value })}
                placeholder="บ้านสวนบางแค"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>{isEn ? "Bedtime" : "เวลานอน"}</label>
              <input
                type="time"
                value={draft.bedtime || "21:00"}
                onChange={(e) => setDraft({ ...draft, bedtime: e.target.value })}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>{isEn ? "Care Notes" : "หมายเหตุการดูแล"}</label>
            <textarea
              rows={2}
              value={draft.cognitiveNotes}
              onChange={(e) => setDraft({ ...draft, cognitiveNotes: e.target.value })}
              placeholder={isEn ? "Helpful reminders for AI..." : "เช่น ชอบให้ชวนคุยเรื่องหลาน"}
              className={TEXTAREA_CLASS}
            />
          </div>
        </section>

        {/* Card 2: บุคลิก AI */}
        <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#0066FF]/20 text-[#0066FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
              {isEn ? "AI Persona" : "บุคลิก AI"}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PERSONA_OPTIONS.map((opt) => {
              const selected = (draft.aiPersonalityPreset || "warm_gentle") === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      aiPersonalityPreset: opt.id,
                      aiVoiceRoleLabel:
                        draft.aiVoiceRoleLabel?.trim() || opt.defaultRoleTh,
                    })
                  }
                  className={`text-left p-3 rounded-2xl transition cursor-pointer ${
                    selected
                      ? "bg-[#EFF6FF] dark:bg-[#0066FF]/25 ring-1.5 ring-[#0066FF] text-[#1B2A6B] dark:text-white"
                      : "bg-[#F8FAFC] dark:bg-white/5 hover:bg-[#F1F5F9] dark:hover:bg-white/10 text-[#1F2937] dark:text-white/85"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium">
                      {isEn ? opt.enTitle : opt.thTitle}
                    </span>
                    {selected && (
                      <Check
                        className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#60A5FA] shrink-0"
                        strokeWidth={2}
                      />
                    )}
                  </div>
                  <p className="text-[11px] font-normal text-[#6B7280] dark:text-white/60 mt-0.5 leading-snug">
                    {isEn ? opt.enHint : opt.thHint}
                  </p>
                </button>
              );
            })}
          </div>

          <div>
            <label className={LABEL_CLASS}>
              {isEn ? "AI Name" : "ชื่อเรียกแทนตัว AI"}
            </label>
            <input
              type="text"
              value={draft.aiVoiceRoleLabel || ""}
              onChange={(e) => setDraft({ ...draft, aiVoiceRoleLabel: e.target.value })}
              placeholder="น้องอุ่นใจ"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              {isEn ? "Extra Style Notes" : "คำแนะนำสไตล์การพูดเพิ่มเติม"}
            </label>
            <textarea
              rows={2}
              value={draft.aiPersonalityCustomPrompt || ""}
              onChange={(e) =>
                setDraft({ ...draft, aiPersonalityCustomPrompt: e.target.value })
              }
              placeholder={
                isEn
                  ? "Optional tone or topic notes..."
                  : "เช่น พูดสุภาพ ชอบชวนคุยเรื่องดอกไม้"
              }
              className={TEXTAREA_CLASS}
            />
          </div>
        </section>
      </div>

      {/* Tier 2B: Routines & Medications Checklist */}
      <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(11,18,52,0.08)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#0066FF]/20 text-[#0066FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <CalendarCheck className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-medium text-[#111827] dark:text-white truncate">
                {isEn ? "Routines & Meds" : "กิจวัตรและยา"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddRoutine((prev) => !prev)}
            className="min-h-[38px] px-3.5 rounded-full bg-[#F1F5F9] dark:bg-white/10 hover:bg-[#E2E8F0] dark:hover:bg-white/15 text-[13px] font-normal text-[#1B2A6B] dark:text-white inline-flex items-center gap-1 cursor-pointer shrink-0 transition"
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>{isEn ? "Add" : "เพิ่มรายการ"}</span>
          </button>
        </div>

        {showAddRoutine && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 rounded-2xl bg-[#F8FAFC] dark:bg-white/5">
            <input
              type="time"
              value={rtTime}
              onChange={(e) => setRtTime(e.target.value)}
              className={`${INPUT_CLASS} sm:col-span-2 tabular-nums`}
            />
            <select
              value={rtCategory}
              onChange={(e) => setRtCategory(e.target.value as RoutineCategory)}
              className={`${INPUT_CLASS} sm:col-span-3`}
            >
              <option value="medication">{isEn ? "Medication" : "ทานยา"}</option>
              <option value="meal">{isEn ? "Meal" : "อาหาร"}</option>
              <option value="hydration">{isEn ? "Hydration" : "ดื่มน้ำ"}</option>
              <option value="safety">{isEn ? "Safety" : "ความปลอดภัย"}</option>
              <option value="activity">{isEn ? "Activity" : "กิจกรรม"}</option>
            </select>
            <input
              type="text"
              value={rtTitle}
              onChange={(e) => setRtTitle(e.target.value)}
              placeholder={isEn ? "Title" : "ชื่อรายการ เช่น ยาความดัน"}
              className={`${INPUT_CLASS} sm:col-span-3`}
            />
            <input
              type="text"
              value={rtDetails}
              onChange={(e) => setRtDetails(e.target.value)}
              placeholder={isEn ? "Details" : "รายละเอียด"}
              className={`${INPUT_CLASS} sm:col-span-2`}
            />
            <button
              type="button"
              disabled={savingRoutine || !rtTitle.trim()}
              onClick={(e) => void handleAddRoutine(e)}
              className="sm:col-span-2 min-h-[44px] rounded-2xl bg-[#0066FF] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {isEn ? "Save" : "เพิ่ม"}
            </button>
          </div>
        )}

        {vault.routines.length === 0 ? (
          <p className="py-6 text-center text-[13px] font-normal text-[#6B7280] dark:text-white/60">
            {isEn ? "No routines added yet." : "ยังไม่มีรายการกิจวัตร"}
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] dark:divide-white/10">
            {vault.routines.map((rt) => {
              const done = rt.lastCompletedDate === todayIso;
              return (
                <div
                  key={rt.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => void handleCheckIn(rt.id, !done)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                        done
                          ? "bg-[#059669] text-white"
                          : "border-2 border-[#CBD5E1] dark:border-white/30 group-hover:border-[#0066FF]"
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[14px] font-normal truncate ${
                          done
                            ? "text-[#9CA3AF] dark:text-white/45 line-through"
                            : "text-[#111827] dark:text-white"
                        }`}
                      >
                        {rt.title}
                      </p>
                      <p className="text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums truncate">
                        {rt.time} · {isEn ? CATEGORY_EN[rt.category] : CATEGORY_TH[rt.category]}
                        {rt.details ? ` · ${rt.details}` : ""}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteRoutine(rt.id)}
                    aria-label={isEn ? "Delete" : "ลบ"}
                    className="w-8 h-8 rounded-full hover:bg-red-50 dark:hover:bg-red-500/15 text-[#9CA3AF] hover:text-[#DC2626] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tier 3: Collapsed Extra Topics, Safety Guardrails & Emergency Webhook */}
      <CaregiverDisclosureCard
        title={
          isEn
            ? "Memories, Safety & Emergency Contact"
            : "เรื่องที่ชอบ ขอบเขตความปลอดภัย และผู้ดูแลหลัก"
        }
        subtitle={
          isEn
            ? "Favorite topics, restricted names, sensitive info & webhook"
            : "หัวข้อชวนคุย รายชื่อต้องห้าม และช่องทางแจ้งเตือนฉุกเฉิน"
        }
        icon={<Shield className="w-4 h-4" strokeWidth={1.8} />}
      >
        <div className="pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className={LABEL_CLASS}>
                {isEn ? "Favorite Songs / Food" : "เพลงเก่าและอาหารที่ชอบ"}
              </label>
              <input
                type="text"
                value={draft.favoriteSongs}
                onChange={(e) => setDraft({ ...draft, favoriteSongs: e.target.value })}
                placeholder={isEn ? "Favorite songs..." : "เพลงที่ชอบ"}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                {isEn ? "Hobbies & Garden" : "งานอดิเรก / ต้นไม้ / สัตว์เลี้ยง"}
              </label>
              <input
                type="text"
                value={draft.pastOccupationOrHobbies}
                onChange={(e) =>
                  setDraft({ ...draft, pastOccupationOrHobbies: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                {isEn ? "Weather City" : "จังหวัดสำหรับเช็กอากาศ"}
              </label>
              <input
                type="text"
                value={draft.weatherCity || ""}
                onChange={(e) => setDraft({ ...draft, weatherCity: e.target.value })}
                placeholder="Bangkok"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                {isEn ? "Custom Favorite Topics" : "เรื่องที่ชอบชวนคุย"}
              </label>
              <textarea
                rows={2}
                value={draft.customFavoriteTopics || ""}
                onChange={(e) =>
                  setDraft({ ...draft, customFavoriteTopics: e.target.value })
                }
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className={LABEL_CLASS}>
                {isEn
                  ? "Deceased Loved Ones (comma-separated)"
                  : "บุคคลที่ล่วงลับ (คั่นด้วย ,)"}
              </label>
              <input
                type="text"
                value={deceasedText}
                onChange={(e) => setDeceasedText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                {isEn
                  ? "Sensitive Topics to Protect (comma-separated)"
                  : "ข้อมูลอ่อนไหวที่ห้ามถาม (คั่นด้วย ,)"}
              </label>
              <input
                type="text"
                value={sensitiveText}
                onChange={(e) => setSensitiveText(e.target.value)}
                placeholder="รหัสผ่าน, OTP, เลขบัญชี"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>
                  {isEn ? "Caregiver Name" : "ชื่อผู้ดูแลหลัก"}
                </label>
                <input
                  type="text"
                  value={draft.caregiverName}
                  onChange={(e) => setDraft({ ...draft, caregiverName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>
                  {isEn ? "Relation" : "ความสัมพันธ์"}
                </label>
                <input
                  type="text"
                  value={draft.caregiverRelation}
                  onChange={(e) =>
                    setDraft({ ...draft, caregiverRelation: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={draft.caregiverWebhookUrl}
                onChange={(e) =>
                  setDraft({ ...draft, caregiverWebhookUrl: e.target.value })
                }
                placeholder="https://hook.make.com/..."
                className={`${INPUT_CLASS} flex-1 font-mono text-[13px]`}
              />
              <button
                type="button"
                disabled={testingWebhook || !draft.caregiverWebhookUrl.trim()}
                onClick={() => void handleTestWebhook()}
                className="min-h-[44px] px-4 rounded-2xl bg-[#F1F5F9] dark:bg-white/10 text-[13px] font-normal text-[#1B2A6B] dark:text-white cursor-pointer disabled:opacity-45 shrink-0"
              >
                {testingWebhook ? "..." : isEn ? "Test" : "ทดสอบ"}
              </button>
            </div>
          </div>
        </div>
      </CaregiverDisclosureCard>
    </form>
  );
};
