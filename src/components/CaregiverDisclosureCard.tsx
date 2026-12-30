import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface CaregiverDisclosureCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  meta?: string;
  children: React.ReactNode;
}

export const CaregiverDisclosureCard: React.FC<CaregiverDisclosureCardProps> = ({
  title,
  subtitle,
  icon,
  defaultOpen = false,
  meta,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="bg-white dark:bg-[#18234A] rounded-[22px] overflow-hidden shadow-[0_2px_14px_rgba(11,18,52,0.08)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[60px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <span className="w-9 h-9 rounded-2xl bg-[#EFF6FF] dark:bg-[#0066FF]/20 text-[#0066FF] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-[15px] font-medium text-[#111827] dark:text-white leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] font-normal text-[#6B7280] dark:text-white/60 leading-snug mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {meta && (
            <span className="text-[12px] font-normal text-[#6B7280] dark:text-white/55 tabular-nums hidden sm:inline">
              {meta}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-[#6B7280] dark:text-white/60 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
            strokeWidth={1.8}
          />
        </div>
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-[#F1F5F9] dark:border-white/10 min-w-0 overflow-x-hidden">
          {children}
        </div>
      )}
    </section>
  );
};
