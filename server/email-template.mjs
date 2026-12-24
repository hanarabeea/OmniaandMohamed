// Builds the RSVP email (subject + plain text + HTML).
// Email clients ignore most modern CSS, so this uses tables and inline styles only.

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Invitation palette (same as the website).
const INK = "#2B2826";
const ROSE = "#B07F6F";
const MUTED = "#8a7d76";
const BLUSH = "#E7DBD1";
const PAPER = "#FFFDFB";
const LINE = "#e9ddd3";
const SERIF = "Georgia, 'Times New Roman', serif";

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Cairo" }).format(date);

const row = (label, valueHtml) => `
  <tr>
    <td style="padding:14px 0;border-bottom:1px solid ${LINE};width:38%;vertical-align:top;font:12px ${SERIF};letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">${label}</td>
    <td dir="auto" style="padding:14px 0;border-bottom:1px solid ${LINE};vertical-align:top;font:16px ${SERIF};color:${INK};">${valueHtml}</td>
  </tr>`;

const dash = `<span style="color:#b9aca5;">—</span>`;
const orDash = (v) => (v ? escapeHtml(v).replace(/\n/g, "<br>") : dash);

export const buildRsvpEmail = ({
  name, attending, guests, phone, email, message, siteUrl, receivedAt = new Date(),
}) => {
  const yes = attending === "Yes";
  const when = formatDate(receivedAt);

  // Subjects are plain-text headers: keep them on one line (no header injection).
  const subjectName = name.replace(/\s+/g, " ");
  const subject = yes
    ? `RSVP · ${subjectName} · Attending${guests > 1 ? ` (${guests} guests)` : ""}`
    : `RSVP · ${subjectName} · Can't attend`;

  const badge = yes
    ? `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#e3ead8;color:#2f5a2a;font:bold 13px ${SERIF};">✓ Will attend</span>`
    : `<span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#f3dcd7;color:#8a3a2e;font:bold 13px ${SERIF};">✕ Can't attend</span>`;

  const messageBlock = message
    ? `<div dir="auto" style="margin-top:2px;padding:14px 16px;background:${BLUSH};border-left:3px solid ${ROSE};border-radius:4px;font:16px/1.6 ${SERIF};color:${INK};">${escapeHtml(message).replace(/\n/g, "<br>")}</div>`
    : dash;

  const phoneHtml = phone ? `<a href="tel:${escapeHtml(phone.replace(/[^\d+]/g, ""))}" style="color:${ROSE};text-decoration:none;">${escapeHtml(phone)}</a>` : "";
  const emailHtml = email ? `<a href="mailto:${escapeHtml(email)}" style="color:${ROSE};">${escapeHtml(email)}</a>` : dash;

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:${BLUSH};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BLUSH};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <tr>
          <td style="background:${INK};border-radius:14px 14px 0 0;padding:30px 28px;text-align:center;">
            <div style="font:12px ${SERIF};letter-spacing:3px;text-transform:uppercase;color:#d9c3b6;">New RSVP</div>
            <div style="margin-top:8px;font:italic 30px ${SERIF};color:#ffffff;">Mohamed &amp; Omnia</div>
          </td>
        </tr>
        <tr>
          <td style="background:${PAPER};border-radius:0 0 14px 14px;padding:28px;">
            <div dir="auto" style="font:26px ${SERIF};color:${INK};">${escapeHtml(name)}</div>
            <div style="margin-top:12px;">${badge}</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;border-top:1px solid ${LINE};">
              ${yes ? row("Guests", `${guests} ${guests === 1 ? "person" : "people"}`) : ""}
              ${phoneHtml ? row("Phone", phoneHtml) : ""}
              ${row("Email", emailHtml)}
              ${row("Message", messageBlock)}
              ${row("Received", escapeHtml(when))}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 8px;text-align:center;font:12px ${SERIF};color:${MUTED};">
            Sent automatically from your engagement invitation${siteUrl ? ` · <a href="${escapeHtml(siteUrl)}" style="color:${ROSE};">${escapeHtml(siteUrl)}</a>` : ""}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    "New RSVP - Mohamed & Omnia",
    "",
    `Name: ${name}`,
    `Attending: ${yes ? "Yes" : "No"}`,
    ...(yes ? [`Guests: ${guests}`] : []),
    ...(phone ? [`Phone: ${phone}`] : []),
    `Email: ${email || "-"}`,
    `Message: ${message || "-"}`,
    `Received: ${when}`,
    ...(siteUrl ? ["", siteUrl] : []),
  ].join("\n");

  return { subject, html, text };
};

// A guest's note from the "Write Us a Message" section: written text, or a drawing.
// A drawing is attached to the email as a PNG and shown inline (cid:guest-drawing).
export const buildMessageEmail = ({ name, message, drawn, siteUrl, receivedAt = new Date() }) => {
  const when = formatDate(receivedAt);
  const subjectName = name.replace(/\s+/g, " ");
  const subject = `Message · ${subjectName}${drawn ? " · Drawing" : ""}`;

  const body = drawn
    ? `<img src="cid:guest-drawing" alt="Drawing from ${escapeHtml(name)}" width="504" style="display:block;width:100%;max-width:504px;height:auto;border:1px solid ${LINE};border-radius:6px;">`
    : `<div dir="auto" style="padding:16px 18px;background:${BLUSH};border-left:3px solid ${ROSE};border-radius:4px;font:17px/1.65 ${SERIF};color:${INK};">${escapeHtml(message).replace(/\n/g, "<br>")}</div>`;

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:${BLUSH};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BLUSH};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <tr>
          <td style="background:${INK};border-radius:14px 14px 0 0;padding:30px 28px;text-align:center;">
            <div style="font:12px ${SERIF};letter-spacing:3px;text-transform:uppercase;color:#d9c3b6;">${drawn ? "New drawn message" : "New message"}</div>
            <div style="margin-top:8px;font:italic 30px ${SERIF};color:#ffffff;">Mohamed &amp; Omnia</div>
          </td>
        </tr>
        <tr>
          <td style="background:${PAPER};border-radius:0 0 14px 14px;padding:28px;">
            <div style="font:12px ${SERIF};letter-spacing:1.5px;text-transform:uppercase;color:${MUTED};">From</div>
            <div dir="auto" style="margin:4px 0 20px;font:26px ${SERIF};color:${INK};">${escapeHtml(name)}</div>
            ${body}
            <div style="margin-top:20px;padding-top:14px;border-top:1px solid ${LINE};font:13px ${SERIF};color:${MUTED};">Received ${escapeHtml(when)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 8px;text-align:center;font:12px ${SERIF};color:${MUTED};">
            Sent automatically from your engagement invitation${siteUrl ? ` · <a href="${escapeHtml(siteUrl)}" style="color:${ROSE};">${escapeHtml(siteUrl)}</a>` : ""}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    "New message - Mohamed & Omnia",
    "",
    `From: ${name}`,
    drawn ? "Message: a drawing (attached as drawing.png)" : `Message: ${message}`,
    `Received: ${when}`,
    ...(siteUrl ? ["", siteUrl] : []),
  ].join("\n");

  return { subject, html, text };
};
