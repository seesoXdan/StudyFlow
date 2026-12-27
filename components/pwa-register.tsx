"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAsk } from "@/store/ask";

/**
 * 서비스 워커를 등록해 앱처럼 설치하고 인터넷 없이도 열 수 있게 한다. 앱이 이미
 * 열려 있을 때 알림을 누르면 서비스 워커가 보낸 말을 받아 홈으로 데려간다.
 */
export function PwaRegister() {
  const router = useRouter();
  const pathname = usePathname();
  const open = useAsk((s) => s.open);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const register = () => {
      navigator.serviceWorker.register(`${base}/sw.js`).catch(() => {
        /* 등록하지 못해도 앱은 그대로 쓸 수 있다 */
      });
    };
    // 화면이 다 뜬 뒤에 이 코드가 돌면 load는 이미 지나갔다.
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== "ask" || typeof e.data.ask !== "string") return;
      open(e.data.ask);
      if (pathname !== "/") router.push("/");
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [open, pathname, router]);

  return null;
}
