import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  MapPin,
  Search,
  X,
} from "lucide-react";

export interface CareLocationItem {
  id: string;
  nameTh: string;
  nameEn: string;
  subtitleTh: string;
  subtitleEn: string;
  iconEmoji: string;
  deviceStatusTh: string;
  deviceStatusEn: string;
  distanceCaption?: string;
  isDefault?: boolean;
}

export const DEFAULT_CARE_LOCATIONS: CareLocationItem[] = [
  {
    id: "living-room",
    nameTh: "ห้องนั่งเล่น",
    nameEn: "Living Room",
    subtitleTh: "แท่นชาร์จไม้เท้า",
    subtitleEn: "Cane Base",
    iconEmoji: "🛋️",
    deviceStatusTh: "ESP32 พร้อม",
    deviceStatusEn: "ESP32 Ready",
    distanceCaption: "0 ม.",
    isDefault: true,
  },
  {
    id: "bedroom",
    nameTh: "ห้องนอน",
    nameEn: "Bedroom",
    subtitleTh: "ปุ่มหัวเตียง",
    subtitleEn: "Bedside SOS",
    iconEmoji: "🛏️",
    deviceStatusTh: "พร้อม",
    deviceStatusEn: "Active",
    distanceCaption: "8 ม.",
  },
  {
    id: "dining-kitchen",
    nameTh: "ครัว",
    nameEn: "Kitchen",
    subtitleTh: "จุดทานยา",
    subtitleEn: "Pillbox",
    iconEmoji: "🍽️",
    deviceStatusTh: "ซิงค์แล้ว",
    deviceStatusEn: "Synced",
    distanceCaption: "12 ม.",
  },
  {
    id: "garden-patio",
    nameTh: "สวน",
    nameEn: "Garden",
    subtitleTh: "ทางเดินเช้า",
    subtitleEn: "Walkway",
    iconEmoji: "🌿",
    deviceStatusTh: "Wi-Fi ดี",
    deviceStatusEn: "Wi-Fi OK",
    distanceCaption: "25 ม.",
  },
];

interface SuperAppPickerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLocationId: string;
  onSelectLocation: (location: CareLocationItem) => void;
  language: "th" | "en";
}

export const SuperAppPickerSheet: React.FC<SuperAppPickerSheetProps> = ({
  isOpen,
  onClose,
  selectedLocationId,
  onSelectLocation,
  language,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const isEn = language === "en";

  const filteredLocations = DEFAULT_CARE_LOCATIONS.filter((loc) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      loc.nameTh.toLowerCase().includes(q) ||
      loc.nameEn.toLowerCase().includes(q)
    );
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="picker-sheet-title"
          onClick={onClose}
        >
          <motion.div
            key="picker-sheet"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-full max-w-md bg-white rounded-t-[10px] sm:rounded-[10px] border border-[#E5E5E2] overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#E5E5E2] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#141413]" strokeWidth={2} />
                <h2
                  id="picker-sheet-title"
                  className="font-thai-wide text-sm font-bold text-[#141413]"
                >
                  {isEn ? "Room" : "เลือกห้อง"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? "Close" : "ปิด"}
                className="w-8 h-8 rounded-[6px] hover:bg-[#F7F7F5] flex items-center justify-center text-[#575753] hover:text-[#141413] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-[#E5E5E2] bg-[#F7F7F5]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#787872] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isEn ? "Search" : "ค้นหา"}
                  className="w-full h-9 pl-8 pr-3 rounded-[6px] bg-white border border-[#E5E5E2] text-xs font-medium text-[#141413] placeholder:text-[#787872] focus:outline-none focus:border-[#132053] transition-colors"
                />
              </div>
            </div>

            <div className="divide-y divide-[#E5E5E2] overflow-y-auto pb-safe">
              {filteredLocations.map((item) => {
                const isSelected = item.id === selectedLocationId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(item);
                      onClose();
                    }}
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-150 ${
                      isSelected ? "bg-[#F2F3F7]" : "bg-white hover:bg-[#F7F7F5]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[6px] bg-[#F7F7F5] border border-[#E5E5E2] flex items-center justify-center text-base shrink-0">
                        {item.iconEmoji}
                      </div>
                      <div className="text-left min-w-0">
                        <p className="font-thai-wide text-sm font-semibold text-[#141413] truncate">
                          {isEn ? item.nameEn : item.nameTh}
                        </p>
                        <p className="text-xs text-[#787872] mt-0.5 tabular-nums">
                          {isEn ? item.deviceStatusEn : item.deviceStatusTh} · {item.distanceCaption}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-[#132053] text-white"
                          : "bg-white border border-[#D0D0CA]"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
