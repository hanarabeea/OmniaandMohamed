# Mohamed & Omnia — Engagement invitation

One page (`index.html`), the two photos in `img/`, and a small server that emails
RSVP answers through Gmail — the same setup as the other invitation sites.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the same three Gmail values
   (`SMTP_USER`, `SMTP_PASS` = Gmail App Password, `CONTACT_EMAIL`).
   `.env.local` is in `.gitignore` and must never be uploaded.
3. `npm run test-email` — sends one sample RSVP to check Gmail works.
4. `npm run server` — the invitation is at http://localhost:3001
   (`npm run server` needs Node 22.15 or newer; on an older Node use `npm run dev`, which is the same without the `--use-system-ca` flag.)

## Change things

- Guest messages: the "Write Us a Message" section sends a written note or a drawing to the same Gmail inbox (`POST /api/message`).
- Music: `media/wedding-song.mp3` (starts when the seal is tapped, loops). While the couple compare songs, opening the site with `?song=2` at the end of the link plays `media/wedding-song-2.mp3` instead.
- Envelope: `img/envelope.jpg` is the closed envelope, `media/envelope-opening.mp4` is the opening film (it should start on that same picture and end on white).
- Photos: replace `img/photo1.jpg` (top) and `img/photo2.jpg` (bottom).
- Date, time, place and map pin: the `CONFIG` block near the top of the script in `index.html`.
- Calendar: if the date or time changes, also update `media/omnia-mohamed-engagement.ics` (times in it are UTC, two hours behind Cairo).

## Running on Vercel

The site also works straight from Vercel: `index.html`, `img/` and `media/` are served as they are, and
`api/rsvp.mjs` and `api/message.mjs` run as Vercel functions that send the emails.

In the Vercel project, open Settings -> Environment Variables and add the same three values as `.env.local`:
`SMTP_USER`, `SMTP_PASS` (Gmail App Password) and `CONTACT_EMAIL`. Then redeploy: Vercel only gives new
values to deployments made after they were added.
