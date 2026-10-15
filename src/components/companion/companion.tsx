"use client";

import { Footprints, Info, RotateCcw, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteSentimentHistoryAction } from "@/app/actions/selfcare";
import { setAiConsentAction } from "@/app/actions/settings";
import { applyResetDayAction, previewResetDayAction } from "@/app/actions/tasks";
import { ResponsiveDialog, useConfirm } from "@/components/app/dialogs";
import { Panel, PanelTitle } from "@/components/app/primitives";
import { StickerArt } from "@/components/stickers/sticker-art";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LABEL_META, type SentimentAnalysis, type SentimentLabel } from "@/lib/sentiment/types";
import { cn } from "@/lib/utils";

type Props = {
  aiEnabled: boolean;
  aiProviderConfigured: boolean;
  energy: number | null;
  suggestions: Array<{ id: string; title: string; icon: string | null; priority: string }>;
  history: Array<{ id: string; label: string; confidence: number; source: string; createdAt: string }>;
  incompleteToday: number;
};

export function Companion(p: Props) {
  const router = useRouter();
  const { confirm, dialog } = useConfirm();
  const [text, setText] = useState("");
  const [save, setSave] = useState(false);
  const [result, setResult] = useState<SentimentAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, start] = useTransition();
  const [resetOpen, setResetOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  async function analyze(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, energy: p.energy ?? undefined, saveAsJournal: save }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setResult(data);
      setDismissed(false);
      if (save) setText("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (!p.aiEnabled) {
    return (
      <Panel className="mx-auto max-w-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <StickerArt name="cloud" size={64} />
          <h2 className="text-lg font-semibold">Meet your gentle companion</h2>
          <p className="text-sm text-muted-foreground">
            Write a short check-in and the companion reflects back the general tone (like “stressed” or “calm”), suggests one small next step, and
            offers encouragement.
          </p>
        </div>
        <ul className="my-5 grid gap-2.5 text-sm">
          {[
            "It only analyzes text you choose to submit. Nothing runs in the background.",
            p.aiProviderConfigured
              ? "Your text goes to the configured AI provider for that one request. It isn't stored unless you choose “save to journal”, and it's never logged."
              : "No AI provider is configured, so analysis runs entirely on this server with a simple built-in method.",
            "Only the label (for example “calm”) and a confidence score are kept, so you can see trends. You can delete them any time.",
            "Your writing is never used to train AI models.",
            "This is supportive, not medical. It doesn't diagnose anything. If you're struggling, please reach out to someone you trust or a local helpline.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <Button
          className="w-full"
          size="lg"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await setAiConsentAction(true);
              if (!r.ok) toast.error(r.error);
            })
          }
        >
          Turn on the companion
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">You can turn it off in Settings whenever you like.</p>
      </Panel>
    );
  }

  const meta = result ? LABEL_META[result.label] : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="grid content-start gap-5">
        <Panel>
          <PanelTitle>How&apos;s it going?</PanelTitle>
          <form onSubmit={analyze} className="grid gap-3">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. I have so much to do today and I don't know where to start."
              className="min-h-28"
              maxLength={4000}
              aria-label="Your check-in"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={save} onCheckedChange={setSave} aria-label="Save to my journal" />
                Save to my journal
              </label>
              <Button type="submit" className="ml-auto" disabled={loading || text.trim().length < 3}>
                <Sparkles /> {loading ? "Reflecting…" : "Check in"}
              </Button>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        </Panel>

        {loading && <div className="h-48 animate-pulse rounded-2xl bg-muted" aria-busy aria-label="Analyzing" />}

        {result && meta && !dismissed && !loading && (
          <section data-tone={meta.tone} className="animate-rise relative rounded-2xl border bg-[var(--tone-soft)] p-5" aria-live="polite">
            <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2" aria-label="Dismiss" onClick={() => setDismissed(true)}>
              <X />
            </Button>
            <div className="mb-3 flex items-center gap-3">
              <span className="text-3xl" aria-hidden>{meta.emoji}</span>
              <div>
                <p className="font-semibold text-[var(--tone-ink)]">{meta.title}</p>
                <p className="text-xs text-muted-foreground">
                  Confidence {Math.round(result.confidence * 100)}% · {result.source === "ai" ? "AI companion" : "Built-in analyzer"}
                </p>
              </div>
            </div>
            <p className="text-sm">{result.explanation}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-card/80 p-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">One small next step</p>
                <p className="mt-1 text-sm font-medium">{result.nextStep}</p>
              </div>
              <div className="rounded-xl bg-card/80 p-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">A note for you</p>
                <p className="mt-1 text-sm">{result.message}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {result.suggestBreakdown && (
                <Button variant="secondary" size="sm" render={<Link href="/tasks?view=today" />}>
                  <Footprints /> Break a task into steps
                </Button>
              )}
              {result.suggestBreak && (
                <Button variant="secondary" size="sm" render={<Link href="/self-care" />}>
                  🫖 Take a short break
                </Button>
              )}
              {p.incompleteToday > 3 && (
                <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
                  <RotateCcw /> Reset my day
                </Button>
              )}
            </div>
            <p className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" /> Supportive suggestions, not professional or medical advice.
            </p>
          </section>
        )}

        <Panel>
          <PanelTitle>Tasks that fit your energy</PanelTitle>
          {p.energy ? (
            p.suggestions.length ? (
              <>
                <p className="mb-3 text-sm text-muted-foreground">
                  Your energy today is {p.energy}/5. {p.energy <= 2 ? "Here are a couple of light ones. Even one is plenty." : "Here are a few that might suit you."}
                </p>
                <ul className="grid gap-2">
                  {p.suggestions.map((t) => (
                    <li key={t.id} className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
                      <span aria-hidden>{t.icon ?? "◦"}</span>
                      <span className="flex-1">{t.title}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No open tasks right now. Enjoy the breathing room.</p>
            )
          ) : (
            <p className="text-sm text-muted-foreground">
              Log your energy in the daily check-in on <Link href="/" className="font-medium text-primary">Home</Link> and I&apos;ll suggest tasks that match it.
            </p>
          )}
        </Panel>
      </div>

      <div className="grid content-start gap-5">
        <Panel>
          <PanelTitle>Reset my day</PanelTitle>
          <p className="mb-3 text-sm text-muted-foreground">
            Too much on your plate? Keep your three most important tasks for today and gently move the rest to tomorrow. You&apos;ll see a preview first.
          </p>
          <Button variant="secondary" className="w-full" onClick={() => setResetOpen(true)}>
            <RotateCcw /> Reset my day
          </Button>
        </Panel>

        <Panel>
          <PanelTitle
            action={
              p.history.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    confirm({
                      title: "Delete check-in history?",
                      description: "This removes every saved mood label and confidence score. Your journal entries stay.",
                      onConfirm: async () => {
                        const r = await deleteSentimentHistoryAction();
                        if (!r.ok) toast.error(r.error);
                        else toast.success("History deleted");
                      },
                    })
                  }
                >
                  <Trash2 /> Clear
                </Button>
              )
            }
          >
            Recent check-ins
          </PanelTitle>
          {p.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your check-ins will appear here. Only labels are stored, never your words.</p>
          ) : (
            <ul className="grid gap-2">
              {p.history.map((h) => {
                const m = LABEL_META[h.label as SentimentLabel];
                return (
                  <li key={h.id} className="flex items-center gap-2 text-sm">
                    <span aria-hidden>{m?.emoji ?? "•"}</span>
                    <span className="flex-1">{m?.title ?? h.label}</span>
                    <span className="text-xs text-muted-foreground">{new Date(h.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/insights" className="mt-3 inline-block text-sm font-medium text-primary">See mood trends →</Link>
        </Panel>

        <Panel>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Companion is on</p>
              <p className="text-xs text-muted-foreground">Turn off to stop all analysis and suggestions.</p>
            </div>
            <Switch
              checked
              aria-label="Companion enabled"
              onCheckedChange={(v) =>
                !v &&
                start(async () => {
                  const r = await setAiConsentAction(false);
                  if (!r.ok) toast.error(r.error);
                  else toast.success("Companion turned off");
                })
              }
            />
          </div>
        </Panel>
      </div>

      {resetOpen && <ResetDayDialog onClose={() => setResetOpen(false)} />}
      {dialog}
    </div>
  );
}

function ResetDayDialog({ onClose }: { onClose: () => void }) {
  const [plan, setPlan] = useState<null | { keep: Array<{ id: string; title: string; icon: string | null }>; move: Array<{ id: string; title: string; icon: string | null }> }>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    let alive = true;
    previewResetDayAction().then((r) => {
      if (!alive) return;
      if (r.ok) setPlan(r.data);
      else toast.error(r.error);
    });
    return () => {
      alive = false;
    };
  }, []);
  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title="Reset my day" description="A lighter plan, without the guilt.">
      {!plan ? (
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
      ) : plan.keep.length + plan.move.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Nothing to reset. Today is already light 🌿</p>
      ) : (
        <div className="grid gap-4">
          <div>
            <p className="mb-2 text-sm font-medium">Keep for today</p>
            <ul className="grid gap-1.5">
              {plan.keep.map((t) => (
                <li key={t.id} className="rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">{t.icon} {t.title}</li>
              ))}
            </ul>
          </div>
          {plan.move.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Move to tomorrow</p>
              <ul className="grid gap-1.5">
                {plan.move.map((t) => (
                  <li key={t.id} className={cn("rounded-xl border px-3 py-2 text-sm text-muted-foreground")}>{t.icon} {t.title}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>Not now</Button>
            <Button
              className="flex-1"
              disabled={pending || plan.move.length === 0}
              onClick={() =>
                start(async () => {
                  const r = await applyResetDayAction();
                  if (!r.ok) return void toast.error(r.error);
                  toast.success(`Done. ${r.data.kept} for today, ${r.data.moved} moved to tomorrow. Breathe 🌿`);
                  onClose();
                })
              }
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </ResponsiveDialog>
  );
}
