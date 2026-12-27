import { create } from "zustand";

/** 알림을 눌러 열었을 때 숙제를 물을 수업. "수업id@날짜" */
interface AskState {
  ask: string | null;
  open: (ask: string) => void;
  clear: () => void;
}

export const useAsk = create<AskState>((set) => ({
  ask: null,
  open: (ask) => set({ ask }),
  clear: () => set({ ask: null }),
}));
