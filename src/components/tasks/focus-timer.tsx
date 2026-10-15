"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FocusMode = { minutes: number; label: string; taskTitle?: string };

const PRESETS: FocusMode[] = [
  { minutes: 5, label: "Just 5 minutes" },
  { minutes: 25, label: "Focus" },
  { minutes: 5, label: "Short break" },
  { minutes: 15, label: "Long break" },
];

function notify(title: string, body: string) {
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, tag: "focus" });
  } catch {}
}

/** Pomodoro-style timer with gentle messages. Uses wall-clock deadlines so it stays accurate in background tabs. */
export function FocusTimer({ mode, onModeChange }: { mode: FocusMode; onModeChange: (m: FocusMode) => void }) {
  const [remaining, setRemaining] = useState(mode.minutes * 60);
  const [running, setRunning] = useState(false);
  const deadline = useRef<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the mode changes
    setRemaining(mode.minutes * 60);
    deadline.current = null;
    setRunning(mode.label === "Just 5 minutes" && Boolean(mode.taskTitle));
  }, [mode]);

  useEffect(() => {
    if (!running) return;
    deadline.current ??= Date.now() + remaining * 1000;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.round((deadline.current! - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        deadline.current = null;
        const isBreak = /break/i.test(mode.label);
        const msg = isBreak
          ? "Break's over. Ease back in whenever you're ready."
          : mode.minutes <= 5
            ? "Five minutes done! Keep going if it feels good — or stop here, that counts too."
            : "Lovely focus session. Time for a short break — stretch, sip some water.";
        toast.success(msg, { duration: 8000 });
        notify(isBreak ? "Break finished" : "Focus session done 🌷", msg);
      }
    }, 500);
    return () => clearInterval(id);
  }, [running, mode, remaining]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const pct = 100 - (remaining / (mode.minutes * 60)) * 100;

  return (
    <div className="grid gap-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onModeChange(p)}
            aria-pressed={mode.label === p.label}
            className={cn("shrink-0 rounded-full border px-3 py-1 text-xs", mode.label === p.label && "border-transparent bg-accent font-medium text-accent-foreground")}
          >
            {p.label}
          </button>
        ))}
      </div>
      {mode.taskTitle && <p className="truncate text-sm text-muted-foreground">Working on: <span className="font-medium text-foreground">{mode.taskTitle}</span></p>}
      <div className="flex items-center gap-4">
        <div className="relative grid size-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--primary) ${pct}%, var(--muted) 0)` }}>
          <div className="grid size-[84px] place-items-center rounded-full bg-card">
            <span className="tabular text-xl font-semibold" role="timer" aria-live="off" aria-label={`${mm} minutes ${ss} seconds remaining`}>
              {mm}:{ss}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setRunning((r) => !r)} aria-label={running ? "Pause timer" : "Start timer"}>
            {running ? <Pause /> : <Play />} {running ? "Pause" : "Start"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Reset timer"
            onClick={() => {
              setRunning(false);
              deadline.current = null;
              setRemaining(mode.minutes * 60);
            }}
          >
            <RotateCcw />
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {mode.label === "Just 5 minutes"
          ? "Commit to only five minutes. Starting is the hardest part — and five minutes is enough."
          : /break/i.test(mode.label)
            ? "Step away from the screen. Breathe, stretch, refill your water."
            : "One thing at a time. Notifications can wait."}
      </p>
    </div>
  );
}
