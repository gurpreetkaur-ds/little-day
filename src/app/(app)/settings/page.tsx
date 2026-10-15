import { PageHeader } from "@/components/app/primitives";
import { SettingsForm } from "@/components/settings/settings-form";
import { db } from "@/db";
import { requireUser } from "@/server/auth-guard";
import { getNotificationPrefs, getPreferences } from "@/server/services/preferences";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [prefs, notif] = await Promise.all([getPreferences(db, user.id), getNotificationPrefs(db, user.id)]);
  const timeZones = Intl.supportedValuesOf("timeZone");
  if (!timeZones.includes(prefs.timeZone)) timeZones.unshift(prefs.timeZone);
  return (
    <>
      <PageHeader title="Settings" sticker="bow" subtitle="Make it yours." />
      <SettingsForm name={user.name} email={user.email} prefs={prefs} notif={notif} timeZones={timeZones} />
    </>
  );
}
