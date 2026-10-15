"use client";

import {
  Bot,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Flower2,
  Home,
  LineChart,
  Menu,
  Plus,
  Settings,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CalculatorPanel } from "@/components/calculator/calculator";
import { StickerArt } from "@/components/stickers/sticker-art";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { useQuickAdd } from "./quick-add";

export const NAV = [
  { href: "/", label: "Home", icon: Home, mobile: true },
  { href: "/tasks", label: "Tasks", icon: CheckCircle2, mobile: true },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, mobile: true },
  { href: "/finance", label: "Finance", icon: Wallet, mobile: true },
  { href: "/calculator", label: "Calculator", icon: Calculator },
  { href: "/self-care", label: "Self-Care", icon: Flower2 },
  { href: "/companion", label: "AI Companion", icon: Bot },
  { href: "/insights", label: "Insights", icon: LineChart },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

function QuickAddMenu({ className, compact }: { className?: string; compact?: boolean }) {
  const qa = useQuickAdd();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button className={className} size={compact ? "icon" : "default"} aria-label="Quick add" />}
      >
        <Plus />
        {!compact && "New"}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => qa.openTask()}>✅ Task</DropdownMenuItem>
        <DropdownMenuItem onClick={() => qa.openEvent()}>📅 Event</DropdownMenuItem>
        <DropdownMenuItem onClick={() => qa.openTransaction({ type: "expense" })}>🧾 Expense</DropdownMenuItem>
        <DropdownMenuItem onClick={() => qa.openTransaction({ type: "income" })}>🌱 Income</DropdownMenuItem>
        <DropdownMenuItem onClick={() => qa.openJournal({ kind: "note" })}>📝 Note</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children, userName }: { children: React.ReactNode; userName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const qa = useQuickAdd();
  const [moreOpen, setMoreOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-background focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop / iPad landscape sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-5 lg:flex" aria-label="Main navigation">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <StickerArt name="flower" size={30} />
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </Link>
        <QuickAddMenu className="mb-4 w-full" />
        <nav className="grid gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground",
                "aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto px-3 text-xs text-muted-foreground">Signed in as {userName}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="pt-safe sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center gap-2 px-4">
            <Link href="/" className="flex items-center gap-2">
              <StickerArt name="flower" size={26} />
              <span className="font-semibold tracking-tight">{APP_NAME}</span>
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Open calculator" onClick={() => setCalcOpen(true)}>
                <Calculator />
              </Button>
              <QuickAddMenu compact />
            </div>
          </div>
        </header>

        {/* Desktop floating calculator button */}
        <Button
          variant="outline"
          size="icon"
          className="fixed right-6 bottom-6 z-30 hidden size-12 rounded-full shadow-soft lg:inline-flex"
          aria-label="Open calculator"
          onClick={() => setCalcOpen(true)}
        >
          <Calculator />
        </Button>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur-md lg:hidden" aria-label="Main navigation">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.filter((n) => "mobile" in n && n.mobile).map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className="flex h-14 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium text-muted-foreground aria-[current=page]:text-primary"
              >
                <Icon className="size-[22px]" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="flex h-14 w-full flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium text-muted-foreground"
              aria-haspopup="dialog"
            >
              <Menu className="size-[22px]" aria-hidden />
              More
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="pb-safe rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <nav className="grid grid-cols-3 gap-2 px-4 pb-6" aria-label="More pages">
            {NAV.filter((n) => !("mobile" in n)).map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMoreOpen(false)}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className="flex flex-col items-center gap-2 rounded-2xl border bg-card p-4 text-center text-sm font-medium shadow-soft aria-[current=page]:bg-accent"
              >
                <Icon className="size-6 text-primary" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      <Sheet open={calcOpen} onOpenChange={setCalcOpen}>
        <SheetContent side="right" className="pb-safe w-full overflow-y-auto sm:max-w-sm">
          <SheetHeader>
            <SheetTitle>Calculator</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            <CalculatorPanel
              compact
              onUseAmount={(type, amount) => {
                setCalcOpen(false);
                qa.openTransaction({ type, amount });
              }}
            />
            <Button variant="link" className="mt-2 px-0" onClick={() => { setCalcOpen(false); router.push("/calculator"); }}>
              Open full calculator & money tools →
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
