# radiantsoftware.dev

Static site for Radiant Software, served by GitHub Pages. Plain HTML and CSS, no build step and no JavaScript.

- `index.html`: the whole site
- `styles.css`: styles
- `favicon.svg`: sun mark
- `CNAME`: tells GitHub Pages the custom domain

Preview locally: `python3 -m http.server 8000`, then open http://localhost:8000.

## Going live

### 1. GitHub
1. Create a public repo `Tyrel-Parker/radiantsoftware` and push `main`.
2. Repo **Settings → Pages**: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Custom domain: `radiantsoftware.dev` (the `CNAME` file already sets it).
4. Optional but recommended: verify the domain under your GitHub account's
   **Settings → Pages → Verified domains**, which stops anyone else's repo from claiming it.

### 2. Cloudflare DNS (radiantsoftware.dev zone)
| Type  | Name | Content                  | Proxy    |
|-------|------|--------------------------|----------|
| A     | @    | 185.199.108.153          | DNS only |
| A     | @    | 185.199.109.153          | DNS only |
| A     | @    | 185.199.110.153          | DNS only |
| A     | @    | 185.199.111.153          | DNS only |
| AAAA  | @    | 2606:50c0:8000::153      | DNS only |
| AAAA  | @    | 2606:50c0:8001::153      | DNS only |
| AAAA  | @    | 2606:50c0:8002::153      | DNS only |
| AAAA  | @    | 2606:50c0:8003::153      | DNS only |
| CNAME | www  | tyrel-parker.github.io   | DNS only |

`.dev` is on browsers' HSTS preload list, so browsers only ever load it over HTTPS: the site
won't open at all until GitHub has issued its certificate (usually minutes to an hour).

Keep them grey-cloud (DNS only) until GitHub shows the certificate as issued, then tick
**Enforce HTTPS** in Pages settings. If you later turn on the orange-cloud proxy, set
Cloudflare SSL/TLS mode to **Full** (not Flexible), or you'll get redirect loops.

### 3. Email: contact@radiantsoftware.dev
Cloudflare **Email → Email Routing**: enable it (Cloudflare adds the MX and SPF records),
then add a route `contact@radiantsoftware.dev` → your personal inbox. This is free and forward-only.
To *reply* from that address, add it as a "Send mail as" alias in Gmail, sending through an
SMTP relay (Resend's free tier works; you already use it for the homelab).

## Before launch
- [ ] Add the Newby-ginnings quote (commented-out `<figure class="quote">` block in the story section)
- [x] Confirm care plan prices, carry-over caps and the $1,800 example (deposit lives in the contract, not the site)
- [ ] Send a test email to contact@radiantsoftware.dev
