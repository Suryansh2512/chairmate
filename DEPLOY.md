# ChairMate — Complete Deployment & Growth Guide

## Build
Run `npm run build` before you push. Vercel runs the same command and will fail the
deploy if it fails locally.

---

## PART 1: DEPLOY IN 60 MINUTES

### Step 1 — Unpack and push to GitHub

```bash
tar -xzf chairmate-final.tar.gz
cd chairmate
git init
git add .
git commit -m "ChairMate MVP — global chair matching protocol"
```

Go to github.com → New repo → name: `chairmate` → Public → Create.

```bash
git remote add origin https://github.com/YOUR_USERNAME/chairmate.git
git branch -M main
git push -u origin main
```

---

### Step 2 — Set up Supabase (20 min)

1. Go to **supabase.com** → New project
   - Name: `chairmate`
   - Region: **ap-south-1** (Singapore, closest to India)
   - Password: something strong, save it

2. Wait ~2 min for provisioning

3. **SQL Editor** → New query → paste entire `supabase-setup.sql` → Run
   This creates the table, indexes and RLS policies.

4. **Storage** → New bucket
   - Name: `chairs`
   - Toggle **Public** ON
   - Click Create

5. **Do not** add an INSERT policy for `anon` on the bucket. A public bucket is
   already readable by URL, and uploads go through the API with the service role key.
   An anon INSERT policy would let anyone upload any file to your storage.
   If you added one earlier (older versions of this guide said to), delete it.

6. **Settings → API** → Copy two values:
   - Project URL
   - service_role key (secret — never commit this)

---

### Step 3 — Deploy to Vercel (10 min)

1. Go to **vercel.com** → Add New Project → Import from GitHub → select `chairmate`

2. Vercel auto-detects Next.js — don't change any build settings

3. **Before clicking Deploy**, expand "Environment Variables" and add:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Your service role key |
   | `NEXT_PUBLIC_SITE_URL` | Your public address, e.g. `https://chairmate.vercel.app` (for link previews) |
   | `RATE_LIMIT_SECRET` | Optional. Any long random string, used to hash IPs. Falls back to the service role key |

4. Click **Deploy**. Takes ~2 min. You'll get a URL like `chairmate.vercel.app`.

5. Open it. Upload a chair. If you see the loading screen → match → it works.

---

### Step 4 — Custom domain (optional but worth it)

- Buy `chairmate.io` or `chairmate.app` on Namecheap (~$10–15/year)
- Vercel → Project → Settings → Domains → Add your domain
- Point your DNS to Vercel's nameservers (shown in dashboard)

---

## PART 2: SEED IT BEFORE GOING LIVE

Load the 77 starter chairs (real, credited Wikimedia Commons photos) so the first
visitors get matches. With `.env.local` filled in:

```bash
npm run seed
```

Then upload 15–20 chairs of your own on top, so the registry isn't only starters.

**Where to get chair photos:**
- Your own desk chair (obvious)
- A chair in another room
- A plastic chair you photograph outside
- Free CC0 chair images from Unsplash (search "plastic chair", "office chair", "wooden chair")
- Download and upload one at a time from different countries in the selector

The more variety in countries and chair types, the better the first impression.

---

## PART 3: HOW THE MATCHING WORKS + HOW TO IMPROVE IT

### Current approach: CLIP + DINOv2
Each upload has its background removed (IS-Net, `lib/background.ts`), then gets two image
embeddings, computed on the server: CLIP (`Xenova/clip-vit-base-patch32`, 512 numbers)
and DINOv2 (`onnx-community/dinov2-small`, 384 numbers). Matching corrects the CLIP vectors for photo style and blends the two
(`lib/matchSpace.ts`), across the newest 500 uploads plus all starter chairs. See the
README, "How matching works", for why and for measured accuracy.

What this means for deploying:
- **No extra keys or services.** The models (~89 + ~24 + ~44 MB) download from Hugging
  Face on the first request of a cold function and are cached in `/tmp`. That request
  takes ~8–10 s; later ones ~1.5 s on one CPU core.
- **Function size:** `next.config.js` leaves out onnxruntime's 343 MB GPU library, which
  keeps the upload function around 120 MB, under Vercel's 250 MB limit.
- **Memory:** about 1 GB while running (measured 945 MB). The default 2 GB is enough.
- **After deploying over an older version,** run `npm run backfill` locally (with
  `.env.local` filled in) so chairs uploaded by the older version can be matched again.

### Upgrade 1: bundle the model
If you'd rather not depend on Hugging Face at runtime, download the model files into the
repo (or at build time), set `env.localModelPath` in `lib/clip.ts` and include the folder
with `outputFileTracingIncludes` in `next.config.js`.

### Upgrade 2: pgvector (fast similarity at scale)
Once you have 1000+ chairs, the JS cosine loop slows down.
Uncomment the pgvector section at the bottom of `supabase-setup.sql`:
1. Enable pgvector extension in Supabase
2. Add `embedding_vec vector(512)` column
3. Create IVFFlat index
4. Change `pages/api/upload.ts` to call the `match_chairs()` SQL function
   (it does not do this yet) and to write `embedding_vec` on insert

This gives you sub-10ms similarity search on millions of chairs.

### Upgrade 3: GPT-4 Vision for a written chair analysis
The report already comes from the photo (CLIP, see README). A vision LLM could add
free-form text, like a fun fact, on top of `buildReport()` in `lib/report.ts`:

```typescript
const response = await fetch('https://api.openai.com/v1/chat/completions', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` },
  body: JSON.stringify({
    model: 'gpt-4o',
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: imageUrl } },
        { type: 'text', text: 'Analyze this chair. Return JSON: { chair_type, era, likely_owner, fun_fact }' }
      ]
    }]
  })
})
```

Cost: ~$0.005 per image, plus an API key and a few seconds per upload.

---

## PART 4: HOW TO MAKE IT GO VIRAL

### The LinkedIn post (post Tuesday–Thursday, 8–9am or 12–1pm IST)

```
I built something absurd this week.

ChairMate — a dead-serious global chair matching protocol.

You upload a photo of your chair.
The algorithm analyzes lumbar support, plastic density, 
and "emotional resilience of armrests."
Then finds someone on Earth with the same chair.

Because divided by borders. United by chairs.

[SCREENSHOT: the 91% chair compatibility match screen]

→ chairmate.vercel.app (link in comments)

Stack: Next.js · Supabase · Tailwind · image embeddings
Built in: 48 hours
Reason: none

#buildinpublic #nextjs #sideproject #webdev
```

**The screenshot is the most important thing.**
Get the match screen with a high compatibility % and two chair photos side by side.
That image does the work.

### Seeding distribution

1. **Post in these communities:**
   - r/webdev, r/programming, r/InternetIsBeautiful
   - Product Hunt (launch on Tuesday for best visibility)
   - Hacker News Show HN: "Show HN: ChairMate – global chair matching by visual similarity"
   - Twitter/X with the screenshot
   - WhatsApp to 5–10 friends and ask them to actually upload a chair

2. **Product Hunt tips:**
   - Launch on Tuesday at 12:01am PST
   - Have 10 friends upvote in the first hour (matters a lot for algo)
   - Tagline: "Divided by borders. United by chairs."

3. **What makes this shareable:**
   - The absurdity is immediately gettable in 2 seconds
   - Everyone has a chair — low barrier to participate
   - The match screen is inherently screenshot-able ("I matched with Poland 91%")
   - The deadpan scientific tone is funny

### Growth loop
Every user who uploads becomes a potential match for the next user.
The more chairs in the DB, the higher the compatibility scores.
Higher scores → better screenshots → more shares → more uploads.

You want to hit 100 chairs as fast as possible. Post in college group chats.
Ask friends to send a photo. "It takes 10 seconds, upload your desk chair."

---

## PART 5: WHAT TO BUILD NEXT

Once you have traction, in priority order:

1. **Share button on result screen** — auto-generates "I matched with 🇵🇱 Poland at 91% chair compatibility" tweet/LinkedIn post. This is your biggest growth lever.

2. **Chair leaderboard** — most uploaded country, rarest chair, most matched chair.

3. **Email capture** — "Enter your email to be notified when someone uploads a matching chair." Creates re-engagement.

4. **Chair personality** — GPT-4V writes a 2-line "personality" for your chair. 
   "This chair has seen too many 2am deadlines. It does not judge."

5. **Chair Hall of Fame** — community votes on categories (Most Tragic, Most Aspirational, Most Likely to Survive a Fire).

6. **Registry-based rarity** — count how many chairs in the registry look like yours. Tried and dropped for now: in real photos CLIP only weakly separates kinds of chair, so the count was noise. Worth retrying with a chair-cropping step first.

---

## TROUBLESHOOTING

| Error | Fix |
|---|---|
| Upload fails silently | Check Supabase Storage bucket is Public |
| "Missing SUPABASE_SERVICE_ROLE_KEY" | Env var not set in Vercel dashboard |
| Match screen shows demo result | API working in fallback mode — check Vercel function logs |
| Build fails on Vercel | Check all 3 env vars are set before deploying |
| Images don't load | Add your Supabase domain to next.config.js `remotePatterns` |
| Every upload fails after a quiet week | Supabase free project paused. Restore it in the Supabase dashboard |
| "That is not a chair" on a real chair | The chair should fill most of the photo. See "Safety checks" in README |
| "The chair network needs a breather" | 20 uploads per hour per IP. Wait, or raise `UPLOAD_LIMIT` in `lib/rateLimit.ts` |
| Link preview shows the wrong site | Set `NEXT_PUBLIC_SITE_URL` and redeploy |

Check Vercel logs at: vercel.com → your project → Functions tab → click `/api/upload`

---

*The chair network awaits.*
