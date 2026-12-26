"use client";

import { useEffect, useState } from "react";
import { toISODate } from "@/lib/date";

export interface Now {
  today: string; // "2026-12-26"
  minutes: number; // 자정부터 지난 분
}

function read(): Now {
  const d = new Date();
  return { today: toISODate(d), minutes: d.getHours() * 60 + d.getMinutes() };
}

/**
 * 지금 날짜와 시각. 1분마다, 그리고 앱을 다시 열 때 갱신된다. 정적으로 미리
 * 만들어 둔 HTML과 어긋나지 않도록 화면이 뜨기 전에는 null이다.
 */
export function useNow(): Now | null {
  const [now, setNow] = useState<Now | null>(null);

  useEffect(() => {
    const tick = () =>
      setNow((prev) => {
        const next = read();
        return prev && prev.today === next.today && prev.minutes === next.minutes ? prev : next;
      });
    tick();
    const timer = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return now;
}
