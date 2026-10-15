import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/auth-forms";
import { getSession } from "@/server/auth-guard";

export const metadata = { title: "Sign in" };

export default async function Page() {
  if (await getSession()) redirect("/");
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
