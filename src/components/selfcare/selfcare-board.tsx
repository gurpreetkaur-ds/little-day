"use client";

import { Bookmark, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addGoalAction, deleteGoalAction, deleteJournalAction, saveMoodAction, setFavoriteQuoteAction, toggleGoalAction } from "@/app/actions/selfcare";
import { useConfirm } from "@/components/app/dialogs";
import { EmptyState, Panel, PanelTitle } from "@/components/app/primitives";
import { useQuickAdd } from "@/components/app/quick-add";
import { MoodCheckin, WaterTracker } from "@/components/home/widgets";
import { StickerArt } from "@/components/stickers/sticker-art";
import { StickerText } from "@/components/stickers/inline-stickers";
import { StickerLayer } from "@/components/stickers/sticker-layer";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { StickerPlacement } from "@/db/schema";
import { QUOTES_BY_ID } from "@/lib/quotes";
import { cn } from "@/lib/utils";
import { JOURNAL_META, type JournalKind } from "./journal-editor";

type Entry = { id: string; kind: string; title: string | null; body: string; icon: string | null; stickers: StickerPlacement[]; createdAt: string };

type Props = {
  today: string;
  waterGoal: number;
  water: number;
  mood: { mood: number; energy: number | null; sleepHours: number | null } | null;
  affirmation: string;
  entries: Entry[];
  goals: Array<{ id: string; title: string; icon: string | null; lastDoneOn: string | null }>;
  favoriteQuotes: string[];
};

const TABS: Array<{ k: JournalKind | "all"; l: string }> = [
  { k: "all", l: "All" },
  { k: "journal", l: "Journal" },
  { k: "gratitude", l: "Gratitude" },
  { k: "win", l: "Wins" },
  { k: "note", l: "Notes" },
  { k: "memory", l: "Memories" },
];

export function SelfCareBoard(p: Props) {
  const qa = useQuickAdd();
  const { confirm, dialog } = useConfirm();
  const [tab, setTab] = useState<JournalKind | "all">("all");
  const [goal, setGoal] = useState("");
  const [sleep, setSleep] = useState(p.mood?.sleepHours?.toString() ?? "");
  const [favs, setFavs] = useState(p.favoriteQuotes);
  const [, start] = useTransition();
  const shown = tab === "all" ? p.entries : p.entries.filter((e) => e.kind === tab);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast.error(r.error);
      else if (ok) toast.success(ok);
    });

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="grid content-start gap-5">
        <div className="relative overflow-hidden rounded-3xl bg-accent p-5 text-accent-foreground">
          <StickerArt name="sparkles" size={44} className="absolute top-3 right-3" />
          <p className="text-xs font-semibold tracking-wide uppercase opacity-70">Today&apos;s affirmation</p>
          <p className="mt-1 pr-12 text-lg font-medium text-balance">{p.affirmation}</p>
        </div>

        <Panel>
          <PanelTitle
            action={
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button size="sm" />}>
                  <Plus /> Write
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {(Object.keys(JOURNAL_META) as JournalKind[]).map((k) => (
                    <DropdownMenuItem key={k} onClick={() => qa.openJournal({ kind: k })}>
                      {JOURNAL_META[k].label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            }
          >
            Journal & reflections
          </PanelTitle>
          <div className="no-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label="Entry type">
            {TABS.map((t) => (
              <button
                key={t.k}
                role="tab"
                aria-selected={tab === t.k}
                onClick={() => setTab(t.k)}
                className={cn("shrink-0 rounded-full border px-3 py-1 text-sm", tab === t.k && "border-transparent bg-accent font-medium text-accent-foreground")}
              >
                {t.l}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <EmptyState
              sticker={tab === "gratitude" ? "heart" : tab === "win" ? "star" : tab === "memory" ? "camera" : "book"}
              title={tab === "gratitude" ? "What's one good thing today?" : tab === "win" ? "Celebrate a small win" : tab === "memory" ? "Keep a little memory" : "Your private journal"}
              action={<Button size="sm" variant="secondary" onClick={() => qa.openJournal({ kind: tab === "all" ? "journal" : tab })}>Start writing</Button>}
            >
              Only you can see these entries.
            </EmptyState>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {shown.map((e) => (
                <li key={e.id} className="relative rounded-2xl border bg-background/60 p-4">
                  <StickerLayer stickers={e.stickers} />
                  <div className="mb-1 flex items-start gap-2">
                    <span className="text-lg" aria-hidden>{e.icon ?? (e.kind === "gratitude" ? "🤍" : e.kind === "win" ? "🌟" : e.kind === "note" ? "📝" : e.kind === "memory" ? "📸" : "📖")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{e.title || JOURNAL_META[e.kind as JournalKind]?.label}</p>
                      <p className="text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Entry actions" />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => qa.openJournal({ id: e.id, kind: e.kind as JournalKind, title: e.title ?? "", body: e.body, icon: e.icon, stickers: e.stickers })}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() =>
                            confirm({
                              title: "Delete this entry?",
                              description: "It will be permanently removed, along with any mood analysis linked to it.",
                              onConfirm: async () => act(() => deleteJournalAction(e.id), "Entry deleted"),
                            })
                          }
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <p className="line-clamp-5 text-sm whitespace-pre-wrap text-muted-foreground"><StickerText text={e.body} /></p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {favs.length > 0 && (
          <Panel>
            <PanelTitle>Favorite quotes</PanelTitle>
            <ul className="grid gap-3">
              {favs.map((id) => {
                const q = QUOTES_BY_ID.get(id);
                if (!q) return null;
                return (
                  <li key={id} className="flex gap-3 rounded-2xl bg-muted/50 p-3">
                    <StickerArt name={q.sticker} size={32} />
                    <blockquote className="flex-1 text-sm">
                      “{q.text}” {q.author && <span className="text-muted-foreground">— {q.author}</span>}
                    </blockquote>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove from favorites"
                      onClick={() => {
                        setFavs((f) => f.filter((x) => x !== id));
                        act(() => setFavoriteQuoteAction(id, false));
                      }}
                    >
                      <Bookmark className="fill-current" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </div>

      <div className="grid content-start gap-5">
        <Panel>
          <PanelTitle>Mood & energy</PanelTitle>
          <MoodCheckin initial={p.mood ? { mood: p.mood.mood, energy: p.mood.energy } : null} />
          <form
            className="mt-4 flex items-end gap-2 border-t pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!p.mood) return void toast.message("Pick a mood first, then add your sleep.");
              const hours = sleep === "" ? null : Number(sleep);
              act(() => saveMoodAction({ mood: p.mood!.mood, energy: p.mood!.energy, sleepHours: hours }), "Sleep saved 🌙");
            }}
          >
            <label className="grid flex-1 gap-1 text-sm">
              <span className="text-muted-foreground">Hours slept last night</span>
              <Input type="number" min={0} max={24} step={0.5} inputMode="decimal" value={sleep} onChange={(e) => setSleep(e.target.value)} />
            </label>
            <Button type="submit" variant="secondary">Save</Button>
          </form>
        </Panel>

        <Panel>
          <PanelTitle>Water 💧</PanelTitle>
          <WaterTracker initial={p.water} goal={p.waterGoal} />
        </Panel>

        <Panel>
          <PanelTitle>Small self-care goals</PanelTitle>
          <ul className="grid gap-1">
            {p.goals.map((g) => {
              const done = g.lastDoneOn === p.today;
              return (
                <li key={g.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                  <input
                    type="checkbox"
                    className="size-5 accent-[var(--primary)]"
                    defaultChecked={done}
                    aria-label={`Done today: ${g.title}`}
                    onChange={(e) => act(() => toggleGoalAction(g.id, e.target.checked), e.target.checked ? "That's self-care 🌷" : undefined)}
                  />
                  <span className={cn("flex-1 text-sm", done && "text-muted-foreground line-through")}>
                    {g.icon} {g.title}
                  </span>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${g.title}`} onClick={() => act(() => deleteGoalAction(g.id))}>
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
          {p.goals.length === 0 && <p className="mb-2 text-sm text-muted-foreground">Ideas: stretch for 2 minutes, step outside, text a friend.</p>}
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!goal.trim()) return;
              act(() => addGoalAction(goal));
              setGoal("");
            }}
          >
            <Input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Add a tiny goal" aria-label="New self-care goal" maxLength={80} />
            <Button type="submit" variant="secondary" size="icon" aria-label="Add goal"><Plus /></Button>
          </form>
        </Panel>

        <Panel>
          <PanelTitle>Gentle breaks</PanelTitle>
          <p className="text-sm text-muted-foreground">
            The focus timer on the Tasks page suggests a break after each session. Turn on break reminders and notifications in{" "}
            <a href="/settings#notifications" className="font-medium text-primary">Settings</a>.
          </p>
        </Panel>
      </div>
      {dialog}
    </div>
  );
}
