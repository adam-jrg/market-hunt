# Market Hunt

A Christmas market photo scavenger hunt for teams.

- The host creates a hunt on their phone and plays along on a team.
- Everyone else joins on their phone by scanning a QR code or typing a 4-letter code, then picks a team.
- Every team gets the same list of things to find: mulled wine, a nutcracker, Santa, and so on.
- Snap a photo of each one. **The first team to send a photo of an item wins it.**
- The game ends when everything is found, the timer runs out, or the host ends it. The team with the most items wins.
- On a tie, the team that reached that total first wins.

## The host's controls

Before the hunt:

- Choose 2–6 teams: 🦌 Reindeer, ⛄ Snowmen, 🧝 Elves, 🍪 Gingerbread, 🐧 Penguins, ⭐ Stars.
- Choose a time limit: none, 30, 45, 60 or 90 minutes.
- Edit the list:
  - Swap or remove any item.
  - Add a random idea from the built-in list of about 45 items.
  - Type your own items.
  - Roll a whole new random list. Items you typed are kept.

During the hunt:

- It's an honour system, so photos count straight away.
- The host can **Undo** a cheeky photo. That item opens up again and the photo is deleted.
- The host can end the hunt early.

Afterwards, everyone sees a podium and a gallery of every winning photo. "Play again" goes back to the lobby with the same teams and a fresh list. **This deletes the old photos**, so save any you want to keep first.

## Run it locally

```bash
npm install
npm run dev
```

1. Open http://localhost:3000 on your computer and click **Create a hunt**.
2. Phones on the same Wi-Fi can scan the QR code, which uses your computer's network IP in dev mode.
3. No database or photo storage is needed locally: everything is kept in memory.

```bash
npm test          # game-engine tests
npm run build     # production build
```

## Deploy to Vercel

1. Sign in and create the project. Both commands are run from this folder:
   ```bash
   npx vercel login
   npx vercel
   ```
   Accept the defaults. Vercel detects that this is a Next.js app.
2. In the Vercel dashboard, open the project → **Storage** and connect two stores:
   - **Upstash for Redis** (free plan). You can connect the same database Odd One Out uses, because this game's keys all start with `mh:`. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
   - **Blob**, with **Public** access, for the photos. This adds `BLOB_READ_WRITE_TOKEN`.
3. Deploy to production:
   ```bash
   npx vercel --prod
   ```

## How it works

- **Server-authoritative:**
  - Every action is a POST to `/api/rooms/[code]/action`. The pure game engine in `lib/hunt/engine.ts` validates it.
  - Photos go to `/api/rooms/[code]/photo`.
  - The server checks that the item is still unclaimed before it uploads anything.
  - The claim itself is saved with an optimistic-concurrency write. If two teams send the same item at the same moment, exactly one wins and the loser's photo is deleted.
- **Small photos:** phones shrink each photo to a JPEG of at most 1600px (a few hundred KB) before sending it, so uploads are quick on market mobile data.
- **Live sync:** screens poll the tiny `/api/rooms/[code]/v` endpoint about once a second.
  - Vercel's CDN caches that endpoint for 1 second.
  - A screen only downloads the full state when the version number changes.
- **Timer:**
  - The countdown uses the server's clock, so it stays correct even if a phone's clock is wrong.
  - When it hits zero, the hunt ends for everyone without needing any background job.
- **Storage:** hunts are a single Redis key that expires after 12 hours. Photos stay in Blob until the host undoes them or plays again.
