import type { CaregiverAlert } from "../types/assistant";

export type CareNotificationStatus = "granted" | "denied" | "default" | "unsupported";

let audioCtxInstance: AudioContext | null = null;

function playEmergencyChime() {
  if (typeof window === "undefined") return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxInstance || audioCtxInstance.state === "closed") {
      audioCtxInstance = new Ctx();
    }
    const ctx = audioCtxInstance;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    // 3 rapid emergency beeps
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1200, now + 0.12);
    osc.frequency.setValueAtTime(880, now + 0.24);
    osc.frequency.setValueAtTime(1200, now + 0.36);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.6);
  } catch {
    // audio autoplay policy might suppress before user gesture
  }
}

function triggerVibration(pattern: number[] = [300, 100, 300, 100, 300, 200, 500]) {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

export const careNotificationService = {
  isSupported(): boolean {
    return typeof window !== "undefined" && "Notification" in window;
  },

  getPermissionStatus(): CareNotificationStatus {
    if (!this.isSupported()) return "unsupported";
    return Notification.permission as CareNotificationStatus;
  },

  hasPermission(): boolean {
    return this.getPermissionStatus() === "granted";
  },

  async requestPermission(): Promise<CareNotificationStatus> {
    if (!this.isSupported()) return "unsupported";
    try {
      const result = await Notification.requestPermission();
      return result as CareNotificationStatus;
    } catch {
      return this.getPermissionStatus();
    }
  },

  async notifyAlert(alert: CaregiverAlert): Promise<boolean> {
    const isSos = alert.category === "sos_button";
    const isCritical = alert.severity === "critical" || isSos;

    // Trigger audio & tactile alert feedback
    playEmergencyChime();
    if (isCritical) {
      triggerVibration([300, 100, 300, 100, 300, 200, 500]);
    } else {
      triggerVibration([200, 100, 200]);
    }

    if (!this.hasPermission()) {
      return false;
    }

    const title = isSos
      ? "🚨 [ฉุกเฉิน SOS] NOLANCane ขอความช่วยเหลือด่วน!"
      : isCritical
      ? "🚨 [เหตุวิกฤต] NOLANCane แจ้งเตือนผู้ดูแล"
      : "⚠️ [แจ้งเตือนความปลอดภัย] NOLANCane";

    const timeStr = new Date(alert.timestamp || Date.now()).toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const body = `${alert.summary || alert.excerpt || "ตรวจพบเหตุฉุกเฉินที่ต้องการการดูแล"}\nเวลา: ${timeStr}`;

    const options: NotificationOptions = {
      body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      tag: `nolancane-alert-${alert.id}`,
      requireInteraction: isCritical,
      silent: false,
      data: {
        url: "/",
        alertId: alert.id,
        category: alert.category,
        timestamp: alert.timestamp || Date.now(),
      },
    };

    // Try service worker showNotification first (native mobile push behavior on Android & iOS PWA)
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if (registration && typeof registration.showNotification === "function") {
          await registration.showNotification(title, options);
          return true;
        }
      } catch {
        // fallback to standard browser notification
      }
    }

    // Fallback to standard window.Notification
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  },

  async sendTestSosNotification(): Promise<{ ok: boolean; status: CareNotificationStatus }> {
    const status = this.getPermissionStatus();
    if (status !== "granted") {
      const requested = await this.requestPermission();
      if (requested !== "granted") {
        return { ok: false, status: requested };
      }
    }

    const testAlert: CaregiverAlert = {
      id: "test-sos-" + Date.now(),
      category: "sos_button",
      severity: "critical",
      source: "esp32",
      summary: "ทดสอบสัญญาณแจ้งเตือน SOS ถึงโทรศัพท์มือถือผู้ดูแล (NOLANCane PWA Real-time Notification)",
      excerpt: "กดปุ่มฉุกเฉิน SOS บนไม้เท้าอัจฉริยะ NOLANCane ค้าง 3 วินาที",
      timestamp: Date.now(),
      acknowledged: false,
    };

    const sent = await this.notifyAlert(testAlert);
    return { ok: sent, status: "granted" };
  },
};
