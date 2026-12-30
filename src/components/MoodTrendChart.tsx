import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  DailyConversationSummary,
  SpokenLanguage,
} from "../types/assistant";

interface MoodTrendChartProps {
  summaries: DailyConversationSummary[];
  language: SpokenLanguage;
  patientName: string;
}

interface ChartPoint {
  date: string;
  shortDate: string;
  thaiDateLabel: string;
  moodScore: number;
  moodLabel: string;
  moodOrWellbeing: string;
  sessionCount: number;
  messageCount: number;
}

const MOOD_TICK_TH: Record<number, string> = {
  1: "1 · กังวลมาก",
  2: "2 · สับสน/ซึม",
  3: "3 · ปกติ",
  4: "4 · สบายใจ",
  5: "5 · แจ่มใสมาก",
};

const MOOD_TICK_EN: Record<number, string> = {
  1: "1 · Distressed",
  2: "2 · Uneasy",
  3: "3 · Neutral",
  4: "4 · Content",
  5: "5 · Cheerful",
};

function formatShortDate(dateIso: string, language: SpokenLanguage): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  if (!y || !m || !d) return dateIso;
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
  return new Intl.DateTimeFormat(language === "en" ? "en-US" : "th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
  }).format(noonUtc);
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
  language: SpokenLanguage;
}

function MoodTooltip({ active, payload, language }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const isEn = language === "en";

  return (
    <div className="bg-white dark:bg-[#131C3D] border border-[#E5E7EB] dark:border-white/10 rounded-2xl p-3 shadow-sm max-w-[240px] space-y-1">
      <p className="text-[12px] font-medium text-[#111827] dark:text-white">
        {isEn ? pt.shortDate : pt.thaiDateLabel}
      </p>
      <p className="text-[12px] font-medium text-[#0066FF] dark:text-[#60A5FA] tabular-nums">
        {pt.moodScore}/5 · {pt.moodLabel}
      </p>
      <p className="text-[11px] font-normal text-[#4B5563] dark:text-white/75 leading-relaxed">
        {pt.moodOrWellbeing}
      </p>
      <p className="text-[11px] font-normal text-[#9CA3AF] dark:text-white/45 tabular-nums">
        {isEn
          ? `${pt.sessionCount} chats · ${pt.messageCount} msgs`
          : `${pt.sessionCount} ครั้ง · ${pt.messageCount} ข้อความ`}
      </p>
    </div>
  );
}

export function MoodTrendChart({
  summaries,
  language,
  patientName,
}: MoodTrendChartProps) {
  const isEn = language === "en";

  const chartData: ChartPoint[] = summaries
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((item) => ({
      date: item.date,
      shortDate: formatShortDate(item.date, language),
      thaiDateLabel: item.thaiDateLabel,
      moodScore: item.moodScore ?? 3,
      moodLabel: item.moodLabel || (isEn ? "Steady" : "ปกติ"),
      moodOrWellbeing: item.moodOrWellbeing,
      sessionCount: item.sessionCount,
      messageCount: item.messageCount,
    }));

  const averageScore =
    chartData.length > 0
      ? (
          chartData.reduce((sum, d) => sum + d.moodScore, 0) / chartData.length
        ).toFixed(1)
      : "-";
  const latestPoint = chartData[chartData.length - 1];

  return (
    <section className="bg-white dark:bg-[#18234A] rounded-[22px] p-5 sm:p-6 space-y-4 shadow-[0_2px_14px_rgba(11,18,52,0.08)]">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-[16px] font-medium text-[#111827] dark:text-white">
            {isEn ? "Mood Trend" : "แนวโน้มอารมณ์"}
          </h2>
          <p className="text-[12px] font-normal text-[#6B7280] dark:text-white/60">
            {isEn
              ? `${patientName} · 14-day view`
              : `${patientName} · 14 วันล่าสุด`}
          </p>
        </div>

        <div className="flex items-center gap-5 shrink-0 text-left">
          <div>
            <p className="text-[11px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Average" : "เฉลี่ย"}
            </p>
            <p className="text-[14px] font-medium text-[#111827] dark:text-white tabular-nums">
              {averageScore === "-" ? "-" : `${averageScore}/5`}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Latest" : "ล่าสุด"}
            </p>
            <p className="text-[14px] font-medium text-[#0066FF] dark:text-[#60A5FA] tabular-nums">
              {latestPoint ? `${latestPoint.moodScore}/5` : "-"}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-normal text-[#6B7280] dark:text-white/55">
              {isEn ? "Days" : "จำนวนวัน"}
            </p>
            <p className="text-[14px] font-medium text-[#111827] dark:text-white tabular-nums">
              {chartData.length}
            </p>
          </div>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-[190px] flex items-center justify-center rounded-2xl bg-[#F8FAFC] dark:bg-white/5 text-[13px] font-normal text-[#6B7280] dark:text-white/60 text-center px-5">
          {isEn
            ? "Start a conversation to see daily mood trends."
            : "เมื่อเริ่มสนทนา กราฟอารมณ์จะแสดงที่นี่อัตโนมัติ"}
        </div>
      ) : (
        <div className="w-full h-[220px] min-w-0">
          <ResponsiveContainer width="100%" height={220} minWidth={220}>
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148,163,184,0.22)"
              />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={{ stroke: "rgba(148,163,184,0.3)" }}
                tickLine={false}
              />
              <YAxis
                domain={[1, 5]}
                ticks={[1, 2, 3, 4, 5]}
                width={84}
                tickFormatter={(val: number) =>
                  (isEn ? MOOD_TICK_EN[val] : MOOD_TICK_TH[val]) || String(val)
                }
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine
                y={3}
                stroke="rgba(148,163,184,0.35)"
                strokeDasharray="4 4"
              />
              <Tooltip content={<MoodTooltip language={language} />} />
              <Line
                type="monotone"
                dataKey="moodScore"
                stroke="#0066FF"
                strokeWidth={2.5}
                dot={{
                  r: 4,
                  fill: "#0066FF",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: "#1B2A6B",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
