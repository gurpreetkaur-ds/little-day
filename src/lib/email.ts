import "server-only";

type Email = { to: string; subject: string; text: string };

/**
 * Sends transactional email through Resend's HTTP API when RESEND_API_KEY + EMAIL_FROM are set.
 * Without them, development prints the message to the server console; production logs only
 * that delivery is unconfigured (never the link or token).
 */
export async function sendEmail({ to, subject, text }: Email) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (key && from) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!res.ok) throw new Error(`Email provider responded ${res.status}`);
    return;
  }
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[dev email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
  } else {
    console.warn("[email] RESEND_API_KEY / EMAIL_FROM not configured; email not sent.");
  }
}
