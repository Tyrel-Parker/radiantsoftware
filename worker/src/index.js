// Contact form endpoint: validates the form, checks Turnstile, and emails it
// to the verified destination inbox through Cloudflare Email Routing.
import { EmailMessage } from "cloudflare:email";

const LIMITS = { name: 100, email: 200, organization: 150, message: 5000 };

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply(405, { error: "Method not allowed" });
    if (!allowed.includes(origin)) return reply(403, { error: "Origin not allowed" });

    let data;
    try {
      data = await request.json();
    } catch {
      return reply(400, { error: "Invalid request" });
    }

    // Honeypot: real people never fill the hidden "website" field.
    if (data.website) return reply(200, { ok: true });

    const f = {};
    for (const [key, max] of Object.entries(LIMITS)) {
      f[key] = String(data[key] ?? "").trim().slice(0, max);
    }
    if (!f.name || !f.message) return reply(400, { error: "Please add your name and a message." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return reply(400, { error: "Please check your email address." });

    const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: String(data.turnstile || ""),
        remoteip: request.headers.get("CF-Connecting-IP") || "",
      }),
    }).then((r) => r.json()).catch(() => ({ success: false }));
    if (!check.success) return reply(400, { error: "The spam check didn't pass. Please try again." });

    const subject = `Website inquiry from ${f.name}${f.organization ? ` (${f.organization})` : ""}`;
    const body = [
      `Name: ${f.name}`,
      `Email: ${f.email}`,
      `Organization: ${f.organization || "-"}`,
      "",
      f.message,
      "",
      "-- Sent from the radiantsoftware.dev contact form. Reply to answer them directly.",
    ].join("\n");

    try {
      const raw = buildMime({ from: env.FROM_ADDRESS, to: env.DESTINATION, replyTo: f.email, subject, body });
      await env.MAILER.send(new EmailMessage(env.FROM_ADDRESS, env.DESTINATION, raw));
    } catch (err) {
      console.error("send failed", err);
      return reply(502, { error: "Sorry, the message couldn't be sent. Please email contact@radiantsoftware.dev." });
    }
    return reply(200, { ok: true });
  },
};

// Minimal RFC 5322 message: UTF-8 subject and base64 body, so any language is safe.
function buildMime({ from, to, replyTo, subject, body }) {
  const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const domain = from.split("@")[1];
  const clean = (s) => s.replace(/[\r\n]/g, " ");
  return [
    `From: Radiant Software website <${from}>`,
    `To: <${to}>`,
    `Reply-To: <${clean(replyTo)}>`,
    `Subject: =?UTF-8?B?${b64(clean(subject))}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
}
