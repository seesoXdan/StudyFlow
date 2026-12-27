"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { useEffect, useRef, type ReactNode } from "react";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ensureDefaultSubjects, rolloverIncomplete } from "@/lib/repositories";
import { todayISO } from "@/lib/date";
import { refreshPushDevice } from "@/lib/push";
import { PwaRegister } from "@/components/pwa-register";

/**
 * 처음 열 때 기본 과목을 넣고, 하루에 한 번 못 끝낸 공부를 오늘로 넘긴다.
 * 알림을 켜 둔 기기는 구독 주소도 다시 적어 둔다.
 * 홈 화면에 설치한 앱은 며칠씩 켜져 있기도 해서, 다시 볼 때마다 날짜를 확인한다.
 */
function DataBootstrap() {
  const { ready, configured } = useAuth();
  const seeded = useRef(false);
  const rolledOn = useRef("");

  useEffect(() => {
    if (!ready || !configured) return;
    if (!seeded.current) {
      seeded.current = true;
      ensureDefaultSubjects().catch((err) =>
        console.error("[StudyFlow] seeding subjects failed", err)
      );
    }
    const rollover = () => {
      if (document.hidden || rolledOn.current === todayISO()) return;
      rolledOn.current = todayISO();
      refreshPushDevice().catch((err) => console.error("[StudyFlow] push refresh failed", err));
      rolloverIncomplete().catch((err) => {
        rolledOn.current = "";
        console.error("[StudyFlow] rollover failed", err);
      });
    };
    rollover();
    document.addEventListener("visibilitychange", rollover);
    return () => document.removeEventListener("visibilitychange", rollover);
  }, [ready, configured]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <DataBootstrap />
        <PwaRegister />
        {children}
        <Toaster
          position="top-center"
          toastOptions={{ className: "rounded-2xl" }}
        />
      </AuthProvider>
    </ThemeProvider>
  );
}
