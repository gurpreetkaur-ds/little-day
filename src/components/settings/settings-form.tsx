"use client";

import { Bell, Download, LogOut, Monitor, Moon, Smartphone, Sun, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteAllJournalAction, deleteSentimentHistoryAction } from "@/app/actions/selfcare";
import {
  deleteAccountAction,
  deleteAllContentAction,
  setAiConsentAction,
  updateNotificationPrefsAction,
  updatePreferencesAction,
  updateProfileAction,
} from "@/app/actions/settings";
import { ResponsiveDialog, useConfirm } from "@/components/app/dialogs";
import { Field, NativeSelect, Panel, PanelTitle } from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { authClient } from "@/lib/auth-client";
import { SUPPORTED_CURRENCIES } from "@/lib/money";
import { cn } from "@/lib/utils";

const PALETTES = [
  { k: "blush", l: "Blush", c: "oklch(0.86 0.06 10)" },
  { k: "lavender", l: "Lavender", c: "oklch(0.84 0.06 300)" },
  { k: "sage", l: "Sage", c: "oklch(0.86 0.06 150)" },
  { k: "sky", l: "Muted blue", c: "oklch(0.86 0.05 245)" },
  { k: "butter", l: "Butter", c: "oklch(0.93 0.08 90)" },
];

type Props = {
  name: string;
  email: string;
  prefs: {
    palette: string;
    colorMode: string;
    currency: string;
    timeZone: string;
    weekStartsOn: number;
    waterGoal: number;
    aiEnabled: boolean;
    moodTrendsEnabled: boolean;
    saveCalculatorHistory: boolean;
  };
  notif: {
    enabled: boolean;
    taskReminders: boolean;
    eventReminders: boolean;
    dailyQuote: boolean;
    dailyQuoteTime: string;
    breakReminders: boolean;
    breakIntervalMinutes: number;
    budgetWarnings: boolean;
    taskNudges: boolean;
    nudgeEveryHours: number;
    nudgeStart: string;
    nudgeEnd: string;
    nudgeUpcoming: boolean;
    nudgePending: boolean;
    nudgeOverdue: boolean;
  };
  timeZones: string[];
};

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsForm(p: Props) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { confirm, dialog } = useConfirm();
  const [, start] = useTransition();
  const [name, setName] = useState(p.name);
  const [palette, setPalette] = useState(p.prefs.palette);
  const [mode, setMode] = useState(p.prefs.colorMode);
  const [perm, setPerm] = useState<string>("default");
  const [standalone, setStandalone] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState<null | "content" | "account">(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only capabilities read after mount */
    setPerm("Notification" in window ? Notification.permission : "unsupported");
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const savePrefs = (patch: Parameters<typeof updatePreferencesAction>[0], msg = "Saved") =>
    start(async () => {
      const r = await updatePreferencesAction(patch);
      if (!r.ok) toast.error(r.error);
      else toast.success(msg);
    });
  const saveNotif = (patch: Parameters<typeof updateNotificationPrefsAction>[0]) =>
    start(async () => {
      const r = await updateNotificationPrefsAction(patch);
      if (!r.ok) toast.error(r.error);
    });

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <Panel>
        <PanelTitle>Account</PanelTitle>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await updateProfileAction(name);
              if (!r.ok) toast.error(r.error);
              else toast.success("Name updated");
            });
          }}
        >
          <Field label="Name" htmlFor="s-name">
            <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </Field>
          <Button type="submit" variant="secondary">Save</Button>
        </form>
        <p className="mt-3 text-sm text-muted-foreground">Signed in as {p.email}</p>
        <Button
          variant="outline"
          className="mt-3"
          onClick={async () => {
            await authClient.signOut();
            router.replace("/sign-in");
            router.refresh();
          }}
        >
          <LogOut /> Sign out
        </Button>
      </Panel>

      <Panel>
        <PanelTitle>Appearance</PanelTitle>
        <p className="mb-2 text-sm font-medium">Theme palette</p>
        <div className="mb-5 flex flex-wrap gap-3" role="radiogroup" aria-label="Theme palette">
          {PALETTES.map((pl) => (
            <button
              key={pl.k}
              role="radio"
              aria-checked={palette === pl.k}
              onClick={() => {
                setPalette(pl.k);
                document.documentElement.dataset.palette = pl.k;
                savePrefs({ palette: pl.k as "blush" }, "Palette updated");
              }}
              className={cn("flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-xs", palette === pl.k && "border-primary ring-2 ring-ring/40")}
            >
              <span className="size-9 rounded-full" style={{ background: pl.c }} />
              {pl.l}
            </button>
          ))}
        </div>
        <p className="mb-2 text-sm font-medium">Mode</p>
        <div className="grid grid-cols-3 rounded-xl bg-muted p-1" role="radiogroup" aria-label="Color mode">
          {[
            { k: "light", l: "Light", I: Sun },
            { k: "dark", l: "Dark", I: Moon },
            { k: "system", l: "Auto", I: Monitor },
          ].map(({ k, l, I }) => (
            <button
              key={k}
              role="radio"
              aria-checked={mode === k}
              onClick={() => {
                setMode(k);
                setTheme(k);
                savePrefs({ colorMode: k as "light" });
              }}
              className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm", mode === k ? "bg-background font-medium shadow-sm" : "text-muted-foreground")}
            >
              <I className="size-4" /> {l}
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Preferences</PanelTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Currency" htmlFor="s-cur" hint="Used for totals and budgets">
            <NativeSelect id="s-cur" defaultValue={p.prefs.currency} onChange={(e) => savePrefs({ currency: e.target.value })}>
              {SUPPORTED_CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Time zone" htmlFor="s-tz">
            <NativeSelect id="s-tz" defaultValue={p.prefs.timeZone} onChange={(e) => savePrefs({ timeZone: e.target.value })}>
              {p.timeZones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Week starts on" htmlFor="s-week">
            <NativeSelect id="s-week" defaultValue={String(p.prefs.weekStartsOn)} onChange={(e) => savePrefs({ weekStartsOn: Number(e.target.value) as 1 })}>
              <option value="1">Monday</option>
              <option value="0">Sunday</option>
              <option value="6">Saturday</option>
            </NativeSelect>
          </Field>
          <Field label="Daily water goal (glasses)" htmlFor="s-water">
            <Input id="s-water" type="number" min={1} max={20} defaultValue={p.prefs.waterGoal} onBlur={(e) => savePrefs({ waterGoal: Math.max(1, Math.min(20, Number(e.target.value) || 8)) })} />
          </Field>
        </div>
        <div className="mt-2 divide-y">
          <Row label="Save calculator history" hint="Calculations only. Never turned into transactions.">
            <Switch defaultChecked={p.prefs.saveCalculatorHistory} onCheckedChange={(v) => savePrefs({ saveCalculatorHistory: v })} />
          </Row>
        </div>
      </Panel>

      <Panel id="notifications">
        <PanelTitle>Notifications</PanelTitle>
        <div className="mb-3 flex items-start gap-3 rounded-xl bg-muted/60 p-3 text-sm">
          <Bell className="mt-0.5 size-4 shrink-0" />
          <div className="grid gap-2">
            <p>
              Browser permission: <span className="font-medium">{perm === "unsupported" ? "not supported here" : perm}</span>
            </p>
            {perm === "default" && (
              <Button
                size="sm"
                className="w-fit"
                onClick={async () => {
                  const r = await Notification.requestPermission();
                  setPerm(r);
                  if (r === "granted") {
                    saveNotif({ enabled: true });
                    toast.success("Notifications on 🌷");
                  }
                }}
              >
                Allow notifications
              </Button>
            )}
            {perm === "denied" && <p className="text-xs text-muted-foreground">Notifications are blocked in your browser settings for this site.</p>}
            <p className="text-xs text-muted-foreground">
              Reminders show while {process.env.NEXT_PUBLIC_APP_NAME || "Little Day"} is open, in a browser tab or as an installed app. On iPhone, notifications only work after you add the app to your Home Screen (iOS 16.4 or later).
            </p>
          </div>
        </div>
        <div className="divide-y">
          <Row label="Enable reminders"><Switch defaultChecked={p.notif.enabled} onCheckedChange={(v) => saveNotif({ enabled: v })} /></Row>
          <Row label="Task reminders"><Switch defaultChecked={p.notif.taskReminders} onCheckedChange={(v) => saveNotif({ taskReminders: v })} /></Row>
          <Row label="Event reminders"><Switch defaultChecked={p.notif.eventReminders} onCheckedChange={(v) => saveNotif({ eventReminders: v })} /></Row>
          <TaskCheckIns notif={p.notif} save={saveNotif} />
          <Row label="Gentle daily quote" hint="A motivational note once a day">
            <div className="flex items-center gap-2">
              <Input type="time" className="h-8 w-28" defaultValue={p.notif.dailyQuoteTime} aria-label="Daily quote time" onBlur={(e) => e.target.value && saveNotif({ dailyQuoteTime: e.target.value })} />
              <Switch defaultChecked={p.notif.dailyQuote} onCheckedChange={(v) => saveNotif({ dailyQuote: v })} aria-label="Daily quote" />
            </div>
          </Row>
          <Row label="Break reminders" hint="After focus sessions">
            <Switch defaultChecked={p.notif.breakReminders} onCheckedChange={(v) => saveNotif({ breakReminders: v })} />
          </Row>
          <Row label="Budget warnings" hint="At 80% and 100% of a budget">
            <Switch defaultChecked={p.notif.budgetWarnings} onCheckedChange={(v) => saveNotif({ budgetWarnings: v })} />
          </Row>
        </div>
      </Panel>

      <Panel id="privacy">
        <PanelTitle>Privacy & AI</PanelTitle>
        <div className="divide-y">
          <Row label="AI companion" hint="Analyzes only check-ins you submit. Never used for training.">
            <Switch
              defaultChecked={p.prefs.aiEnabled}
              onCheckedChange={(v) =>
                start(async () => {
                  const r = await setAiConsentAction(v);
                  if (!r.ok) toast.error(r.error);
                  else toast.success(v ? "Companion on" : "Companion off. No analysis will run.");
                })
              }
            />
          </Row>
          <Row label="Mood trends" hint="Show your private mood chart in Insights">
            <Switch defaultChecked={p.prefs.moodTrendsEnabled} onCheckedChange={(v) => savePrefs({ moodTrendsEnabled: v })} />
          </Row>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button
            variant="outline"
            onClick={() =>
              confirm({
                title: "Delete check-in history?",
                description: "Removes all saved mood labels and confidence scores.",
                onConfirm: async () => {
                  const r = await deleteSentimentHistoryAction();
                  if (r.ok) toast.success("Deleted");
                  else toast.error(r.error);
                },
              })
            }
          >
            Delete check-in history
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              confirm({
                title: "Delete all journal entries?",
                description: "Every journal, gratitude, win and note entry, plus related analysis, will be permanently deleted.",
                onConfirm: async () => {
                  const r = await deleteAllJournalAction();
                  if (r.ok) toast.success("Journal deleted");
                  else toast.error(r.error);
                },
              })
            }
          >
            Delete all journal entries
          </Button>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Install on iPhone & iPad</PanelTitle>
        {standalone ? (
          <p className="text-sm text-muted-foreground">You&apos;re using the installed app ✨</p>
        ) : (
          <ol className="grid gap-2 text-sm">
            <li className="flex gap-2"><Smartphone className="size-4 shrink-0 text-primary" /> Open this site in <b>Safari</b>.</li>
            <li className="ml-6">Tap the <b>Share</b> button (the square with an arrow).</li>
            <li className="ml-6">Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
            <li className="ml-6 text-muted-foreground">On Android or desktop Chrome/Edge, use “Install app” in the browser menu.</li>
          </ol>
        )}
      </Panel>

      <Panel>
        <PanelTitle>Your data</PanelTitle>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" render={<a href="/api/export" download />}>
            <Download /> Export everything (JSON)
          </Button>
          <Button variant="outline" render={<a href="/api/finance/export" download />}>
            <Download /> Transactions (CSV)
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen("content")}>
            <Trash2 /> Delete all my content
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen("account")}>
            <Trash2 /> Delete account
          </Button>
        </div>
      </Panel>

      {deleteOpen && <DangerDialog kind={deleteOpen} onClose={() => setDeleteOpen(null)} />}
      {dialog}
    </div>
  );
}

const CHECK_IN_INCLUDES = [
  { k: "nudgeUpcoming", l: "Coming up soon", e: "⏰" },
  { k: "nudgePending", l: "Still to do today", e: "🌷" },
  { k: "nudgeOverdue", l: "Unfinished from before", e: "🧺" },
] as const;

/** Hourly task check-ins: frequency, active hours and what each check-in mentions. */
function TaskCheckIns({ notif, save }: { notif: Props["notif"]; save: (patch: Parameters<typeof updateNotificationPrefsAction>[0]) => void }) {
  const [on, setOn] = useState(notif.taskNudges);
  const [start, setStart] = useState(notif.nudgeStart);
  const [end, setEnd] = useState(notif.nudgeEnd);
  const [inc, setInc] = useState({ nudgeUpcoming: notif.nudgeUpcoming, nudgePending: notif.nudgePending, nudgeOverdue: notif.nudgeOverdue });
  const saveWindow = (s: string, e: string) => {
    if (!s || !e) return;
    if (e <= s) return void toast.error("“Until” needs to be later than “From”");
    save({ nudgeStart: s, nudgeEnd: e });
  };
  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Hourly task check-ins</p>
          <p className="text-xs text-muted-foreground">A gentle summary of what&apos;s coming up, due today or still open</p>
        </div>
        <Switch
          checked={on}
          aria-label="Hourly task check-ins"
          onCheckedChange={(v) => {
            setOn(v);
            save({ taskNudges: v });
          }}
        />
      </div>
      {on && (
        <div className="mt-3 grid gap-3 rounded-2xl bg-muted/50 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="How often" htmlFor="n-every">
              <NativeSelect id="n-every" defaultValue={String(notif.nudgeEveryHours)} onChange={(e) => save({ nudgeEveryHours: Number(e.target.value) })}>
                <option value="1">Every hour</option>
                <option value="2">Every 2 hours</option>
                <option value="3">Every 3 hours</option>
                <option value="4">Every 4 hours</option>
                <option value="6">Every 6 hours</option>
              </NativeSelect>
            </Field>
            <Field label="From" htmlFor="n-start">
              <Input id="n-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} onBlur={() => saveWindow(start, end)} />
            </Field>
            <Field label="Until" htmlFor="n-end">
              <Input id="n-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} onBlur={() => saveWindow(start, end)} />
            </Field>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Include</p>
            <div className="flex flex-wrap gap-2">
              {CHECK_IN_INCLUDES.map((o) => (
                <button
                  key={o.k}
                  type="button"
                  aria-pressed={inc[o.k]}
                  onClick={() => {
                    const v = !inc[o.k];
                    setInc({ ...inc, [o.k]: v });
                    save({ [o.k]: v });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95",
                    inc[o.k] ? "border-primary/40 bg-primary/15 text-foreground" : "bg-background text-muted-foreground",
                  )}
                >
                  <span aria-hidden>{o.e}</span> {o.l}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Check-ins stay quiet when there&apos;s nothing to mention. These hours also apply to tasks set to “keep reminding me”.
          </p>
        </div>
      )}
    </div>
  );
}

function DangerDialog({ kind, onClose }: { kind: "content" | "account"; onClose: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={kind === "account" ? "Delete your account" : "Delete all content"}
      description={
        kind === "account"
          ? "This permanently deletes your account and everything in it. This can't be undone. Consider exporting first."
          : "Tasks, events, finances, journal and self-care data will be permanently removed. Your account stays."
      }
    >
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = kind === "account" ? await deleteAccountAction(value) : await deleteAllContentAction(value);
            if (!r.ok) return setError(r.error);
            toast.success(kind === "account" ? "Your account has been deleted. Take care 🌷" : "All content deleted");
            onClose();
            if (kind === "account") {
              router.replace("/sign-in");
              router.refresh();
            }
          });
        }}
      >
        <Field label={kind === "account" ? "Confirm with your password" : "Type DELETE to confirm"} htmlFor="danger" error={error}>
          <Input id="danger" type={kind === "account" ? "password" : "text"} autoComplete={kind === "account" ? "current-password" : "off"} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="destructive" className="flex-1" disabled={pending || !value}>
            Permanently delete
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  );
}
