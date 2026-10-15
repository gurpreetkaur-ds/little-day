"use client";

import { createContext, useContext } from "react";

export type CategoryLite = { id: string; kind: string; name: string; icon: string | null; color: string };
export type AccountLite = { id: string; name: string; currency: string };
export type CustomStickerLite = { id: string; name: string; url: string };

export type AppData = {
  user: { name: string; email: string };
  prefs: {
    currency: string;
    timeZone: string;
    weekStartsOn: number;
    waterGoal: number;
    palette: string;
    aiEnabled: boolean;
    saveCalculatorHistory: boolean;
    moodTrendsEnabled: boolean;
  };
  today: string;
  categories: CategoryLite[];
  accounts: AccountLite[];
  customStickers: CustomStickerLite[];
  favoriteStickers: string[];
  tags: string[];
  tasks: Array<{ id: string; title: string }>;
};

const Ctx = createContext<AppData | null>(null);

export function AppDataProvider({ value, children }: { value: AppData; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData must be used inside AppDataProvider");
  return v;
}
