// What happens to an RSVP or a guest message once it arrives: check it, then email it through Gmail.
// Used by both ways of running the site, so they behave exactly the same:
//   - our own server      (server/index.mjs)
//   - Vercel functions    (api/rsvp.mjs, api/message.mjs)
// Each function takes the parsed JSON a guest sent plus the guest's IP, and returns { status, body }.
import { transporter, SMTP_USER, CONTACT_EMAIL, NEXT_PUBLIC_SITE_URL, missingEnv } from "./mailer.mjs";
import { buildRsvpEmail, buildMessageEmail } from "./email-template.mjs";

const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);

// Very small in-memory rate limit: 30 requests per IP per 10 minutes.
// Kept generous on purpose: a whole family on one home Wi-Fi, or many guests on the same
// mobile network, reach the server from a single IP address.
const LIMIT = 30;
const hits = new Map();
const tooMany = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
};

const reply = (status, body) => ({ status, body });

const send = async (mail) => {
  if (missingEnv.length) {
    console.error(`EMAIL NOT CONFIGURED - missing: ${missingEnv.join(", ")}`);
    return reply(500, { error: "Could not send email" });
  }
  try {
    await transporter.sendMail({ to: CONTACT_EMAIL, ...mail });
    return reply(200, { ok: true });
  } catch (error) {
    console.error("Email failed:", error.message);
    return reply(500, { error: "Could not send email" });
  }
};

export const processRsvp = async (data, ip) => {
  if (tooMany(ip)) return reply(429, { error: "Too many requests" });
  if (!data || typeof data !== "object") return reply(400, { error: "Invalid request" });

  const name = clean(data.name, 100);
  const attending = data.attending === "No" || data.attending === "no" ? "No" : "Yes";
  const guests = attending === "Yes" ? Math.min(Math.max(parseInt(data.guests, 10) || 1, 1), 10) : 0;
  const phone = clean(data.phone, 40);
  const email = clean(data.email, 120);
  const message = clean(data.message, 1000);

  if (!name) return reply(400, { error: "Name is required" });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: "Invalid email" });

  const { subject, text, html } = buildRsvpEmail({ name, attending, guests, phone, email, message, siteUrl: NEXT_PUBLIC_SITE_URL });
  return send({ from: `"Engagement RSVP" <${SMTP_USER}>`, ...(email ? { replyTo: email } : {}), subject, text, html });
};

// "Write Us a Message": a written note, or a drawing that arrives as a PNG picture.
const MAX_DRAWING = 3 * 1024 * 1024;
const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const processMessage = async (data, ip) => {
  if (tooMany(ip)) return reply(429, { error: "Too many requests" });
  if (!data || typeof data !== "object") return reply(400, { error: "Invalid request" });

  const name = clean(data.name, 100);
  if (!name) return reply(400, { error: "Name is required" });

  const drawn = data.type === "drawn";
  let message = "";
  let drawing = null;
  if (drawn) {
    // Only a real PNG is accepted, nothing else can be attached.
    const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(data.image || ""));
    if (!match) return reply(400, { error: "Drawing is missing" });
    drawing = Buffer.from(match[1], "base64");
    const isPng = drawing.length > 8 && drawing.subarray(0, 8).equals(PNG_START);
    if (!isPng || drawing.length > MAX_DRAWING) return reply(400, { error: "Drawing is not valid" });
  } else {
    message = clean(data.message, 2000);
    if (!message) return reply(400, { error: "Message is required" });
  }

  const { subject, text, html } = buildMessageEmail({ name, message, drawn, siteUrl: NEXT_PUBLIC_SITE_URL });
  return send({
    from: `"Engagement Messages" <${SMTP_USER}>`,
    subject,
    text,
    html,
    ...(drawn ? { attachments: [{ filename: "drawing.png", content: drawing, contentType: "image/png", cid: "guest-drawing" }] } : {}),
  });
};
