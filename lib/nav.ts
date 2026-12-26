import {
  Home,
  BookOpen,
  CalendarDays,
  CalendarClock,
  FileText,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "홈", icon: Home },
  { href: "/study", label: "공부", icon: BookOpen },
  { href: "/calendar", label: "캘린더", icon: CalendarDays },
  { href: "/exams", label: "시험", icon: FileText },
  { href: "/timetable", label: "시간표", icon: CalendarClock },
];

/** 휴대폰에서는 위쪽 톱니바퀴, PC에서는 사이드바 맨 아래. */
export const SETTINGS_NAV: NavItem = {
  href: "/settings",
  label: "설정",
  icon: Settings,
};

/** Match the current pathname against a nav href (basePath-safe). */
export function isActivePath(pathname: string, href: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (href === "/") return clean === "/";
  return clean === href || clean.startsWith(href + "/");
}
