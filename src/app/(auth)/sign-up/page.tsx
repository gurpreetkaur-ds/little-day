import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth/auth-forms";
import { getSession } from "@/server/auth-guard";

export const metadata = { title: "Create account" };

export default async function Page() {
  if (await getSession()) redirect("/");
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  );
}
