import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 text-[15px] leading-relaxed">
      <Link href="/" className="text-sm text-primary">← Back</Link>
      <h1 className="mt-4 mb-6 text-2xl font-semibold">Privacy at {APP_NAME}</h1>
      <div className="grid gap-4 text-muted-foreground">
        <p><b className="text-foreground">Your data is yours.</b> Tasks, events, finances, journal entries and check-ins belong to your account. Every request is authorized on the server, so other users can never see them.</p>
        <p><b className="text-foreground">Minimal collection.</b> We store your name, email, a securely hashed password, and the content you create. No ads and no third-party trackers.</p>
        <p><b className="text-foreground">AI companion (optional).</b> It is off until you turn it on. When you submit a check-in, that text goes to the configured AI provider for that one request. We keep only the resulting label (such as “calm”) and a confidence score, unless you choose to save the text to your journal. Journal text is never written to logs and never used to train models. The companion offers supportive suggestions. It is not medical advice and does not diagnose anything.</p>
        <p><b className="text-foreground">Finance.</b> Balances come from the amounts you enter. They are not live bank data. We never ask for banking passwords or card numbers.</p>
        <p><b className="text-foreground">Uploads.</b> Custom sticker images are stored privately and served only to you, through short-lived signed links.</p>
        <p><b className="text-foreground">Your controls.</b> In Settings you can export everything as JSON, download transactions as CSV, delete your journal or check-in history, delete all content, or delete your account.</p>
      </div>
    </main>
  );
}
