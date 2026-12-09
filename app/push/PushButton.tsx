"use client";
import { useEffect, useState } from "react";
import { savePushSub } from "./actions";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };

export default function PushButton() {
  const [state, setState] = useState<"loading" | "unsupported" | "ios" | "off" | "on" | "denied">("loading");

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = matchMedia("(display-mode: standalone)").matches;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState(ios && !standalone ? "ios" : "unsupported");
    if (Notification.permission === "denied") return setState("denied");
    navigator.serviceWorker.register("/sw.js").then(r => r.pushManager.getSubscription()).then(s => setState(s ? "on" : "off"));
  }, []);

  async function enable() {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setState("denied");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) });
    const ok = await savePushSub(JSON.parse(JSON.stringify(sub)));
    setState(ok ? "on" : "off");
  }

  if (state === "loading") return null;
  return (
    <div className="push">
      {state === "on" && <span>✅ إشعارات الهاتف مفعّلة على هذا الجهاز</span>}
      {state === "off" && <><span>📲 فعّل الإشعارات حتى يوصلك تنبيه على شاشة التلفون بالوظائف الجديدة ولما شركة توافق على مقابلتك</span><button onClick={enable}>تفعيل الإشعارات</button></>}
      {state === "denied" && <span>⚠️ الإشعارات محظورة. فعّلها من إعدادات المتصفح لهذا الموقع.</span>}
      {state === "ios" && <span>📲 على الآيفون: اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»، وافتح الموقع من الأيقونة حتى تكدر تفعّل الإشعارات.</span>}
      {state === "unsupported" && <span className="muted">متصفحك لا يدعم إشعارات الهاتف.</span>}
    </div>
  );
}
