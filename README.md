# 🪑 ChairMate
### *Upload Your Chair. Find Your People.*

> Somewhere on Earth, someone sits exactly like you.

ChairMate is a dead-serious global chair matching protocol. Users upload photos of their chairs and are matched with visually similar chairs from around the world. The algorithm takes this extremely seriously.

---

## The Concept

Divided by borders. United by chairs.

ChairMate treats furniture with the emotional gravity it deserves. The loading screen runs a rigorous scientific investigation. The match reveals a global soul connection. The world is secretly unified through seating.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 + TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase PostgreSQL |
| Storage | Supabase Storage |
| Embeddings | IS-Net background removal, then CLIP ViT-B/32 + DINOv2 small, all run on the server (ONNX) |
| Similarity | Cosine similarity in JS (pgvector optional) |

---

## Setup

### 1. Clone and install

```bash
git clone <repo>
cd chairmate
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **Storage** → Create a bucket named `chairs` (set to **Public**)
3. Go to **SQL Editor** → Run `supabase-setup.sql`
4. Copy your API keys from **Settings → API**

### 3. Configure environment

```bash
cp .env.local.example .env.local
# Fill in your Supabase credentials
```

### 4. Run

```bash
npm run dev
# Open http://localhost:3000
```

---

## Architecture

```
User picks a chair photo
        ↓
Browser shrinks it to max 1600px JPEG (keeps the request under Vercel's 4.5 MB limit)
        ↓
POST /api/upload  (JSON with base64 image)
        ↓
1. Decode + validate with sharp (rejects non-images)
2. Re-encode to 1024px JPEG, stripping EXIF/GPS metadata
3. Cut the chair out (background removed, cropped), then two image embeddings of it:
   CLIP (512 numbers) and DINOv2 (384)
4. Compare against the 500 newest uploads plus all starter chairs
5. Upload image → Supabase Storage
6. Store chair + embeddings → PostgreSQL
7. Return top 5 matches + analysis
        ↓
Match screen renders
```

---

## Embedding Pipeline

### Image embeddings
`processImage()` in `lib/analysis.ts` first cuts the chair out of the photo: IS-Net
(`lib/background.ts`, `xrds/isnet-general-onnx-int8`, 8-bit, ~44 MB, MIT) finds the main
object, the background is painted white, and the picture is cropped to the chair and
padded to a square. If it finds no clear object, the whole photo is used. Your stored
photo is untouched; only what the models look at changes.

Then two open image models run on that 224px square (no API key, no per-image cost):

- **CLIP ViT-B/32** (`lib/clip.ts`, `Xenova/clip-vit-base-patch32`, 8-bit, ~89 MB): 512
  numbers. CLIP knows what things are called, so it also powers the chair report.
- **DINOv2 small** (`lib/dino.ts`, `onnx-community/dinov2-small`, 8-bit, ~24 MB): 384
  numbers. Trained on pictures only, it pays more attention to shape and parts.

All three download from Hugging Face on the first request of a cold server (~160 MB) and
are cached in the temp folder (`CLIP_CACHE_DIR` to change). First request: about 8–10 s.
After that: ~1.5 s per photo on one CPU core, most of it the background removal. Uses
about 1 GB of RAM (Vercel functions get 2 GB by default).

### How matching works
CLIP alone made bad pairs. Any two product photos on a white background scored about
0.9, the same as two photos of one chair. A brown slatted plastic armchair came out as a
"strong resemblance" to a black metal-legged IKEA chair. And both models look at the
whole photo, so a white plastic chair on grass matched a wooden chair on grass. Three
fixes:

1. **Background removed** before anything else (above).
2. **CLIP is corrected** (`lib/matchSpace.ts`). Every CLIP vector has the average chair photo taken away
   and its "phone photo vs studio shot" direction removed, so what's left is mostly about
   the chair. Both come from `lib/clip-match-space.json`, built by `npm run match-space`
   from ~250 everyday photos and ~125 studio shots.
3. **CLIP and DINOv2 are blended**, half each.

Measured on 200 real-world photos (folding, rocking and barber chairs, thrones), 100
catalog photos of 32 armchairs, and the same 100 catalog photos pasted onto garden,
street and room backgrounds (each chair's photos on different backgrounds):

| | right kind of chair is the top match | same chair, other photo | same chair, mixed backgrounds |
|---|---|---|---|
| CLIP alone, whole photo (first version) | 79% | 84% | 2% |
| Blend, whole photo | 85% | 88% | 2% |
| Blend, background removed (now) | 80% | 86% | 65% |

The middle column barely moves because catalog photos already have plain backgrounds.
The first column drops a little because some of it came from backgrounds: barber chairs
are photographed in barber shops, thrones in palaces. That's the background matching
you don't want. The test photos also helped build the correction, so these numbers
flatter it a little.
It is still not magic: two cheap plastic chairs will look related, and a small registry
means the "best" match may only be the least bad one.

**Match %:** `matchScore()` maps the blended similarity 0.05 → 0% and 0.85 → 100%.
Unrelated chairs show about 0%, a typical best match among the starter chairs about 40%,
the same chair from another angle about 75%, near-twins (two black office chairs shot on
white) 100%. Below 45% the match screen says "Nearest
Chair Found" instead of "Match Found". The very same photo uploaded twice is never shown
as a match.

### Starter chairs
`data/starter-chairs.json` holds 88 photos of common chairs (office, mesh, gaming, folding, airport gate seating,
monobloc, plastic, wicker, rattan, papasan, bentwood café, metal garden, rocking, Adirondack,
Windsor, wingback, bar stool, bean bag, barber, throne and more) from Wikimedia Commons, all public domain or Creative Commons, with their
embeddings and reports worked out. `npm run seed` loads them. They are marked `is_seed`,
take part in matching until they are retired, link to their photo credit, and are listed
on `/credits`. Images are hotlinked from upload.wikimedia.org. Their countries were picked
at random. Remove them all with `delete from chairs where is_seed;`.

**Real uploads replace them, one at a time.** When a new upload is a 69% match or better
(raw similarity 0.60, `RETIRE_SEED_MIN` in `pages/api/upload.ts`) with an active starter
photo, the closest one gets `retired_at` and `retired_by` set. It then stays out of
matching, the gallery and the stats, but the row is kept and still credited. A photo that
is already in the registry retires nothing, so uploading one picture many times cannot empty
a chair type. Starters for chair types nobody uploads stay. To bring one back:
`update chairs set retired_at = null, retired_by = null where id = '...';`
If you delete an upload, bring back what it replaced with
`update chairs set retired_at = null, retired_by = null where retired_by = '<upload id>';`

**Existing rows:** each chair stores `embed_version`, and matching only compares chairs
embedded the current way (`EMBED_VERSION` in `lib/analysis.ts`). Chairs saved by older
versions are skipped until you run `npm run backfill` (reads `.env.local`), which
re-embeds the ones stored in your bucket. Bump `EMBED_VERSION` whenever the embedding
steps change.

### Chair report
The report is read from the photo by the CLIP embedding (`lib/report.ts`), with no
extra model. Every possible answer has a few plain descriptions in `lib/reportPrompts.ts`
("a folding chair", "a chair in a school classroom"). Their CLIP text embeddings are
computed ahead of time into `lib/clip-text-embeddings.json`, and the photo gets
whichever answer it is closest to.

- **Chair type, era, likely owner:** the closest description wins. The scientific name
  belongs to the chair type.
- **Chair type, second opinion:** the starter chairs have hand-checked types. When one
  of them is a close match (raw similarity 0.45 or more), the new chair takes its type
  instead. On the 77 starter chairs (each tested against the other 76) that gets 48
  types exactly right, against 40 from the descriptions alone. CLIP ViT-B/32 is not
  very good at naming chair kinds from words, so expect some wrong types either way.
- **Student probability, structural integrity, emotional resilience, rarity:** each is
  a tug of war between two descriptions (student setting vs not, sturdy vs broken, worn
  vs new, ordinary vs unusual), shown as 1–99.

How good it is, on test photos: armchairs were called Armchair 78% of the time, thrones
got "Possibly ancient" every time and "Ornate Antique" 54% of the time, rocking chairs
were Rocking Chair 44% of the time. Folding vs stackable chairs is close to a coin toss
(both are event chairs). Owner and era are jokes, so "right" is loose: catalog photos on
plain backgrounds nearly always get "Unknown. The chair does not speak of its past."
Structural integrity was not tested on broken chairs (no labelled photos).

After editing any description, run `npm run text-embeddings`. The server refuses to
build a report if a description has no stored embedding.

### Safety checks
Every upload is checked before it is stored (`lib/moderation.ts`). A photo that fails
is never saved.

- **Nudity:** a small NSFW image model, [AdamCodd/vit-base-nsfw-detector](https://huggingface.co/AdamCodd/vit-base-nsfw-detector)
  (Apache-2.0, about 89 MB quantized, pinned to one revision). Blocked at 0.8 or more.
- **Gore and hate symbols:** CLIP compares the whole photo with a few descriptions
  (`MODERATION_DEFS` in `lib/reportPrompts.ts`). Blocked when they win half the score.
- **Not a chair:** CLIP compares "a chair" descriptions with "a selfie", "a dog",
  "a screenshot" and so on. Blocked when the non-chair side clearly wins.

Test results: 196 of 200 ImageNet chair photos and all 124 clean chair photos passed.
86 of 99 non-chair photos were blocked. Both nude test photos were blocked. It is not
perfect: a chair photo that is mostly a person or a room can be rejected, and some
non-chairs get through.

### Uploader names
People can type a name when they upload. It is optional and public: it shows on the
result screen, in the gallery and to anyone whose chair matches theirs. `lib/ownerName.ts`
checks it on the page and again on the server. Up to 30 characters, letters, spaces and
`. ' -` only, so no links, numbers, emails or emoji. English swear words are caught by
[obscenity](https://github.com/jo3-l/obscenity) (MIT), and a short list covers common
Hindi ones. A few real names that start like a swear word are allowed by hand (Harshit,
Shital). "Dick" is still blocked.

### Upload limit
20 uploads per hour per IP address (`lib/rateLimit.ts`). The IP is stored only as a
keyed hash, in the `upload_attempts` table, through the `try_upload_attempt()` function
in `supabase-setup.sql`. If that function is missing or fails, uploads are allowed, so a
database hiccup never blocks the app.

### pgvector
The matching loop runs in JavaScript and only looks at the newest 500 chairs. For more
than that, use the commented pgvector section at the bottom of `supabase-setup.sql`.
The API route does **not** use it yet; you would need to switch `pages/api/upload.ts`
to call the `match_chairs()` function.

---

## Project Structure

```
chairmate/
├── pages/
│   ├── _app.tsx           # App wrapper + grain overlay
│   ├── _document.tsx      # Font loading
│   ├── index.tsx          # Main page (landing → upload → result)
│   ├── credits.tsx        # Photo credits for the starter chairs
│   └── api/
│       ├── upload.ts      # Core: upload + embed + match
│       ├── chairs.ts      # Gallery API
│       └── stats.ts       # Global stats API
├── components/
│   ├── UploadZone.tsx     # Drag-and-drop image upload
│   ├── LoadingScreen.tsx  # The scientific investigation
│   ├── MatchScreen.tsx    # Match reveal + chair report
│   └── Gallery.tsx        # Scrolling global chair registry
├── lib/
│   ├── supabase.ts        # Server-only Supabase client
│   ├── types.ts           # Types, constants, loading messages
│   ├── analysis.ts        # Image decoding and validation
│   ├── clip.ts            # CLIP model and image embedding
│   ├── dino.ts            # DINOv2 model and image embedding
│   ├── background.ts      # Cut the chair out before matching
│   ├── matchSpace.ts      # How two chairs are compared, match %
│   ├── clip-match-space.json      # Generated by npm run match-space
│   ├── report.ts          # Chair report from the CLIP embedding
│   ├── reportPrompts.ts   # Report labels + the descriptions CLIP compares
│   └── clip-text-embeddings.json  # Generated by npm run text-embeddings
├── scripts/
│   ├── backfill-embeddings.ts  # Re-embed old rows
│   ├── seed-starter-chairs.ts  # npm run seed: load data/starter-chairs.json
│   ├── build-match-space.ts    # Rebuild lib/clip-match-space.json
│   └── build-text-embeddings.ts  # Regenerate the report's text embeddings
├── styles/
│   └── globals.css        # Grain texture, animations, typography
├── supabase-setup.sql     # Database schema + RLS
└── .env.local.example     # Environment template
```

---

## Customization

### Loading messages
Edit `LOADING_MSGS` in `lib/types.ts`. The more absurdly specific, the better.

### Chair analysis
Edit the labels and descriptions in `lib/reportPrompts.ts`, then run `npm run text-embeddings`. Short, concrete, visual descriptions work best ("a metal folding chair", not "a resilient chair").

### Countries
Add more countries to `COUNTRIES` in `lib/types.ts`.

---

## Without a backend

If the Supabase variables are missing, the page still loads and the gallery shows sample
chairs, but uploads show an error ("The chair network is offline"). There is no fake
match result: an earlier version showed one whenever anything failed, which hid real bugs.

---

## Deployment

```bash
# Vercel (recommended)
npx vercel

# Or build manually
npm run build
npm start
```

Set environment variables in your deployment platform's dashboard.

Things to know on Vercel:
- `vercel.json` runs the functions in `syd1` (Sydney), next to the Supabase database.
  Change it if your database is somewhere else.
- The upload function loads four models and uses about 1.2 GB of memory. The first
  upload after a quiet spell takes about 12 seconds while the models load; after that
  it is under a second.
- Set `NEXT_PUBLIC_SITE_URL` to your public address so link previews (LinkedIn,
  WhatsApp, X) point at the right `og.png`.
- Supabase free projects pause after about a week with no traffic. Open the Supabase
  dashboard and restore it if uploads start failing after a quiet week.

---

## Philosophy

ChairMate succeeds by taking something absurd — chair matching — with complete sincerity. The loading messages read like a scientific paper. The match result treats furniture kinship with the gravity of a blood test. The chair report uses Latin classifications.

The humor is in the contrast between the gravitas of the presentation and the complete insignificance of the subject matter.

The chairs matter. Act accordingly.

---

*ChairMate is not responsible for emotional attachment to furniture, unexpected international pen-pal relationships, or existential reflections about the nature of seating.*
