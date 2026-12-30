import React, { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCircle2,
  Download,
  Share2,
  Smartphone,
  X,
  PlusSquare,
  ShieldAlert,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import {
  careNotificationService,
  type CareNotificationStatus,
} from "../services/careNotificationService";

interface PWAInstallBannerProps {
  onOpenVaultTab?: (tab: "overview" | "routines" | "esp32") => void;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = () => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIosModal, setShowIosModal] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<CareNotificationStatus>(() =>
    careNotificationService.getPermissionStatus()
  );
  const [isDismissed, setIsDismissed] = useState(false);
  const [testNotificationFeedback, setTestNotificationFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNotificationStatus(careNotificationService.getPermissionStatus());
  }, []);

  const handleRequestNotification = async () => {
    const status = await careNotificationService.requestPermission();
    setNotificationStatus(status);
    if (status === "granted") {
      setTestNotificationFeedback("เปิดรับการแจ้งเตือน SOS สำเร็จแล้ว");
      setTimeout(() => setTestNotificationFeedback(null), 3500);
    }
  };

  const handleTestSosNotification = async () => {
    setTestNotificationFeedback("กำลังส่งสัญญาณทดสอบ SOS...");
    const res = await careNotificationService.sendTestSosNotification();
    if (res.ok) {
      setTestNotificationFeedback("ส่งแจ้งเตือน SOS สำเร็จ! ตรวจสอบที่แถบแจ้งเตือนมือถือ");
    } else {
      setTestNotificationFeedback("กรุณากดอนุญาตการแจ้งเตือน (Allow Notifications)");
    }
    setNotificationStatus(careNotificationService.getPermissionStatus());
    setTimeout(() => setTestNotificationFeedback(null), 5000);
  };

  // If already installed and notification granted, keep UI clean
  const needsInstallPrompt = !isInstalled && (isInstallable || isIOS);
  const needsNotificationPrompt = notificationStatus !== "granted" && notificationStatus !== "unsupported";

  if (isDismissed && !needsNotificationPrompt && !needsInstallPrompt) {
    return null;
  }

  return (
    <>
      <aside
        aria-label="การแจ้งเตือนระบบและการติดตั้ง PWA"
        className="bg-[#141413] text-white text-xs px-4 py-2 relative z-20 border-b border-white/10"
      >
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
            <ShieldAlert className="w-3.5 h-3.5 text-white/75 shrink-0" strokeWidth={2} />
            <span className="text-white/90 font-medium text-xs">
              {isInstalled ? (
                <span className="inline-flex items-center gap-1.5 text-white">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ติดตั้งบนหน้าจอมือถือแล้ว
                </span>
              ) : (
                <span>ติดตั้ง NOLANCane เพื่อรับแจ้งเตือน SOS</span>
              )}
            </span>

            {testNotificationFeedback && (
              <span className="text-amber-300 text-[11px] px-2 py-0.5 rounded-[4px] border border-amber-400/30 bg-white/5">
                {testNotificationFeedback}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center">
            {notificationStatus !== "granted" && notificationStatus !== "unsupported" ? (
              <button
                type="button"
                onClick={handleRequestNotification}
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-[6px] bg-white text-[#141413] hover:bg-neutral-200 font-semibold text-xs transition-colors duration-150 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                เปิดแจ้งเตือน SOS
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTestSosNotification}
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-[6px] bg-white/10 hover:bg-white/18 text-white font-medium text-xs transition-colors duration-150 border border-white/15 cursor-pointer"
                title="ทดสอบส่งเสียงเตือนและการแจ้งเตือนฉุกเฉิน SOS"
              >
                <Bell className="w-3.5 h-3.5" />
                ทดสอบ SOS
              </button>
            )}

            {!isInstalled && (
              <>
                {isIOS ? (
                  <button
                    type="button"
                    onClick={() => setShowIosModal(true)}
                    className="inline-flex items-center gap-1.5 h-7 px-3 rounded-[6px] bg-white/12 hover:bg-white/20 text-white border border-white/15 font-medium text-xs transition-colors duration-150 cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    เพิ่มลง iPhone
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void promptInstall()}
                    className="inline-flex items-center gap-1.5 h-7 px-3 rounded-[6px] bg-white/12 hover:bg-white/20 text-white border border-white/15 font-medium text-xs transition-colors duration-150 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    ติดตั้งแอป
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              className="p-1 text-white/60 hover:text-white rounded-[4px] transition-colors duration-150 ml-1 cursor-pointer"
              aria-label="ปิดแถบแจ้งเตือน"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* iOS Safari Add to Home Screen Instructions Modal */}
      {showIosModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[20px] max-w-md w-full p-5 sm:p-6 border border-[#E5E5E2] text-[#141413]">
            <div className="flex items-center justify-between border-b border-[#E5E5E2] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#1B2A6B]" />
                <h3 className="font-semibold text-base text-[#141413]">
                  วิธีติดตั้งบน iPhone / iPad
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="p-1.5 rounded-[6px] text-[#787872] hover:text-[#141413] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-[#575753]">
              <div className="flex items-start gap-3 p-3 rounded-[18px] bg-[#F7F7F5] border border-[#E5E5E2]">
                <span className="w-5 h-5 rounded-[4px] bg-[#141413] text-white font-semibold flex items-center justify-center shrink-0 text-[11px] tabular-nums">
                  1
                </span>
                <div>
                  <p className="font-medium text-[#141413]">แตะไอคอนแชร์ (Share) ที่แถบเครื่องมือ Safari</p>
                  <p className="text-[#575753] text-xs mt-0.5 flex items-center gap-1">
                    สัญลักษณ์รูปสี่เหลี่ยมพร้อมลูกศรชี้ขึ้น <Share2 className="w-3.5 h-3.5 inline" /> ที่ด้านล่างหน้าจอ
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-[18px] bg-[#F7F7F5] border border-[#E5E5E2]">
                <span className="w-5 h-5 rounded-[4px] bg-[#141413] text-white font-semibold flex items-center justify-center shrink-0 text-[11px] tabular-nums">
                  2
                </span>
                <div>
                  <p className="font-medium text-[#141413]">เลื่อนลงแล้วเลือก &quot;เพิ่มไปยังหน้าจอโฮม&quot;</p>
                  <p className="text-[#575753] text-xs mt-0.5 flex items-center gap-1">
                    <PlusSquare className="w-3.5 h-3.5 inline" /> Add to Home Screen
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-[18px] bg-[#F7F7F5] border border-[#E5E5E2]">
                <span className="w-5 h-5 rounded-[4px] bg-[#141413] text-white font-semibold flex items-center justify-center shrink-0 text-[11px] tabular-nums">
                  3
                </span>
                <div>
                  <p className="font-medium text-[#141413]">แตะ &quot;เพิ่ม&quot; (Add) ที่มุมขวาบน</p>
                  <p className="text-[#575753] text-xs mt-0.5">
                    ไอคอน <strong>NOLANCane</strong> จะปรากฏบนหน้าจอหลัก
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-[18px] bg-[#F7F7F5] border border-[#D0D0CA]">
                <span className="w-5 h-5 rounded-[4px] bg-[#1B2A6B] text-white font-semibold flex items-center justify-center shrink-0 text-[11px] tabular-nums">
                  4
                </span>
                <div>
                  <p className="font-medium text-[#141413]">เปิดแอปจากหน้าจอหลักเพื่อรับแจ้งเตือน SOS</p>
                  <p className="text-[#575753] text-xs mt-0.5">
                    iOS 16.4+ รองรับ Push Notification ในโหมด Standalone PWA
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="h-9 px-4 rounded-[6px] bg-[#1B2A6B] hover:bg-[#142052] text-white font-medium text-xs transition-colors cursor-pointer"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
