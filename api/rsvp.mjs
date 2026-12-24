// Vercel runs this file as /api/rsvp: it emails each RSVP through Gmail.
// It needs three Environment Variables in the Vercel project (Settings -> Environment Variables):
//   SMTP_USER, SMTP_PASS (a Gmail App Password), CONTACT_EMAIL
import { processRsvp } from "../server/handlers.mjs";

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
    const { status, body } = await processRsvp(data, ip);
    return json(body, status);
  },
};
