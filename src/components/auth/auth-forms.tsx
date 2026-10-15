"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

function safeNext(next: string | null): string {
  // Only allow same-site relative paths (prevents open redirects).
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

function friendly(message?: string, status?: number): string {
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (!message) return "Something went wrong. Please try again.";
  if (/invalid (email or password|password|email)/i.test(message)) return "That email and password don't match.";
  if (/already exists/i.test(message)) return "An account with this email already exists. Try signing in.";
  return message;
}

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setPending(true);
        setError(null);
        const { error } = await authClient.signIn.email({
          email: String(fd.get("email")),
          password: String(fd.get("password")),
          rememberMe: true,
        });
        setPending(false);
        if (error) return setError(friendly(error.message, error.status));
        router.replace(safeNext(params.get("next")));
        router.refresh();
      }}
    >
      <h1 className="text-lg font-semibold">Welcome back</h1>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted-foreground hover:text-foreground">
          Forgot password?
        </Link>
        <Link href="/sign-up" className="font-medium text-primary">
          Create account
        </Link>
      </div>
    </form>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const password = String(fd.get("password"));
        if (password.length < 10) return setError("Use at least 10 characters for your password.");
        setPending(true);
        setError(null);
        const { error } = await authClient.signUp.email({
          name: String(fd.get("name")).trim(),
          email: String(fd.get("email")).trim(),
          password,
        });
        setPending(false);
        if (error) return setError(friendly(error.message, error.status));
        router.replace("/");
        router.refresh();
      }}
    >
      <h1 className="text-lg font-semibold">Create your space</h1>
      <Field label="Your name" htmlFor="name">
        <Input id="name" name="name" autoComplete="given-name" required maxLength={60} />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 10 characters. A short phrase works well.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating…" : "Create account"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (sent) {
    return (
      <div className="grid gap-3 text-center">
        <h1 className="text-lg font-semibold">Check your inbox</h1>
        <p className="text-sm text-muted-foreground">If an account exists for that email, we&apos;ve sent a link to reset your password. It expires in 30 minutes.</p>
        <Link href="/sign-in" className="text-sm font-medium text-primary">
          Back to sign in
        </Link>
      </div>
    );
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setPending(true);
        const { error } = await authClient.requestPasswordReset({
          email: String(fd.get("email")),
          redirectTo: "/reset-password",
        });
        setPending(false);
        // Always show the same message so we don't reveal whether an account exists.
        if (error?.status === 429) return setError(friendly(undefined, 429));
        setSent(true);
      }}
    >
      <h1 className="text-lg font-semibold">Reset your password</h1>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        Send reset link
      </Button>
      <Link href="/sign-in" className="text-center text-sm text-muted-foreground">
        Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const [error, setError] = useState<string | null>(params.get("error") ? "This reset link is invalid or has expired." : null);
  const [pending, setPending] = useState(false);
  if (!token) {
    return (
      <div className="grid gap-3 text-center">
        <p className="text-sm">{error ?? "This reset link is missing its token."}</p>
        <Link href="/forgot-password" className="text-sm font-medium text-primary">
          Request a new link
        </Link>
      </div>
    );
  }
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const pw = String(fd.get("password"));
        if (pw.length < 10) return setError("Use at least 10 characters.");
        if (pw !== String(fd.get("confirm"))) return setError("The passwords don't match.");
        setPending(true);
        const { error } = await authClient.resetPassword({ newPassword: pw, token });
        setPending(false);
        if (error) return setError(friendly(error.message, error.status));
        router.replace("/sign-in");
      }}
    >
      <h1 className="text-lg font-semibold">Choose a new password</h1>
      <Field label="New password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <Field label="Confirm password" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        Save password
      </Button>
    </form>
  );
}
