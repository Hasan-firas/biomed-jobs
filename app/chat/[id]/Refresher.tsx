"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// تحديث المحادثة كل 5 ثواني والنزول لآخر رسالة
export default function Refresher() {
  const router = useRouter();
  useEffect(() => {
    document.getElementById("end")?.scrollIntoView();
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
