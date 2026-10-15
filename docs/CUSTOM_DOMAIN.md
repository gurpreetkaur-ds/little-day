# Connecting your custom domain

You'll do this in your own Vercel and registrar accounts. **Never share your registrar password with anyone, including an AI assistant.** Every step below is something you click yourself. Replace `your-domain.com` with your real domain.

## 1. Add the domain in Vercel

Project → **Settings → Domains → Add** → enter `your-domain.com`. Vercel offers to add `www.your-domain.com` too. Pick one as canonical (recommended: the apex `your-domain.com`, with `www` redirecting to it).

Vercel then shows the exact DNS records to create. **Use the values Vercel shows you**, which can differ per project. Typically:

| Host | Type | Value |
| --- | --- | --- |
| `@` (apex) | `A` | `76.76.21.21` (or the IP Vercel displays) |
| `www` | `CNAME` | `cname.vercel-dns.com` (or the project-specific target shown) |

Alternative: switch the domain's **nameservers** to Vercel (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`) and Vercel manages DNS entirely.

## 2. Create the records at your registrar

**Namecheap**: Domain List → Manage → **Advanced DNS** → remove the default "parking" CNAME/URL redirect records → Add New Record: `A Record` host `@`, and `CNAME Record` host `www`. TTL Automatic.

**GoDaddy**: My Products → domain → **DNS** → edit the existing `A @` record (replace "Parked") → edit or add `CNAME www`. Delete any domain forwarding.

**Cloudflare**: DNS → Records → add `A @` and `CNAME www` with **Proxy status: DNS only (grey cloud)**. Vercel must terminate TLS itself; proxied (orange) records break certificate issuance and cause redirect loops. SSL/TLS mode doesn't matter when DNS-only.

**Other registrars**: find "DNS records" / "Zone editor" and add the same two records. Remove conflicting `A`, `AAAA` or `CNAME` records on `@`/`www`, and any URL forwarding.

## 3. Wait & verify

- Propagation usually takes minutes, occasionally up to 48 h. Check with `dig +short your-domain.com` (expect Vercel's IP) and `dig +short www.your-domain.com CNAME`.
- The domain shows **Valid Configuration** in Vercel, and HTTPS certificates are issued automatically.
- `curl -sI http://your-domain.com` → `308` to `https://…`
- `curl -sI https://www.your-domain.com` → `308` to `https://your-domain.com` (if apex is canonical)

## 4. Update the app configuration

1. Set `BETTER_AUTH_URL=https://your-domain.com` for **Production** and redeploy. Auth cookies, origin checks and password-reset links depend on it.
2. Update `EMAIL_FROM` to an address on the domain, and verify the domain in Resend (it gives you SPF/DKIM TXT records to add the same way as above).
3. Sign in on the new domain. Sessions from the `*.vercel.app` URL don't carry over, since cookies are per-domain.

## 5. Final checks

- [ ] HTTPS works on apex and www; www redirects to the canonical host
- [ ] Sign up, sign in, password-reset email link points to the custom domain
- [ ] Add to Home Screen on iPhone from the custom domain (re-add if you installed from the vercel.app URL)
- [ ] Security headers present (see SECURITY.md)
