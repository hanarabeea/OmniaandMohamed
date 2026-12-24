// Vercel runs this file as /api/message: it emails each written or drawn guest message through Gmail.
// It uses the same three Environment Variables as /api/rsvp: SMTP_USER, SMTP_PASS, CONTACT_EMAIL
import { processMessage } from "../server/handlers.mjs";

const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export default {
  async fetch(request) {
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ error: "Invalid request" }, 400);
    }

    const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const { status, body } = await processMessage(data, ip);
    return json(body, status);
  },
};
