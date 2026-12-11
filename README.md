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
| Embeddings | CLIP ViT-B/32 image model, run on the server (transformers.js) |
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
3. CLIP image embedding (512 numbers) from the decoded pixels
4. Upload image → Supabase Storage
5. Store chair + embedding → PostgreSQL
6. Compare against the 500 newest chairs that have a CLIP embedding (cosine similarity)
7. Return top 5 matches + analysis
        ↓
Match screen renders
```

---

## Embedding Pipeline

### CLIP image embeddings
`processImage()` in `lib/analysis.ts` shrinks the photo so its short side is 224px and
passes it to `clipEmbedding()` in `lib/clip.ts`. That runs the open CLIP ViT-B/32 model
(`Xenova/clip-vit-base-patch32`, 8-bit, ~89 MB) on the server and returns 512 numbers
that describe what is in the photo: shape, style, material. Background and lighting
matter much less than they did with the old colour histogram.

- **No API key, no per-image cost.** The model downloads from Hugging Face on the first
  request of a cold server and is cached in the temp folder (`CLIP_CACHE_DIR` to change).
- **Speed:** about 5 s for that first request (download + load), then ~0.1 s per photo.
  Uses ~450 MB of RAM.
- **Match %:** raw CLIP scores never reach 0, so `matchScore()` in `lib/clip.ts`
  rescales them: 0.60 → 0%, 0.95 → 100%. On real-world test photos a typical best match
  shows about 63% and an unrelated kind of chair under 10%. Clean catalog shots read
  higher against each other (white backgrounds look alike).

Measured on 100 catalog photos of 32 armchairs plus 24 tables and sofas: a different photo
of the same chair was the top match 88% of the time (colour histogram: 72%) and in the top
5 96% of the time (86%). On harsher test shots (small chair, dark noisy background,
tinted light) the same product was in the top 5 66% of the time vs 9% for the histogram.
It is good, not magic: very similar chairs (two beige armchairs) can still swap places.

On 200 real-world ImageNet photos (folding, rocking and barber chairs, thrones) mixed
with the 100 armchairs, the top match was the same kind of chair 56–94% of the time
depending on the kind (chance: 17%).

**Existing rows:** chairs saved before the switch have no CLIP embedding and are skipped
by matching. Run `npm run backfill` once (reads `.env.local`) to re-embed the ones stored
in your bucket. The seed rows point at random picsum.photos pictures, not chairs, so the
script leaves them alone.

### Chair report
The report is read from the photo by the same CLIP embedding (`lib/report.ts`), with no
extra model. Every possible answer has a few plain descriptions in `lib/reportPrompts.ts`
("a folding chair", "a chair in a school classroom"). Their CLIP text embeddings are
computed ahead of time into `lib/clip-text-embeddings.json`, and the photo gets
whichever answer it is closest to.

- **Chair type, era, likely owner:** the closest description wins. The scientific name
  belongs to the chair type.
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
│   ├── clip.ts            # CLIP model, image embedding, match score
│   ├── report.ts          # Chair report from the CLIP embedding
│   ├── reportPrompts.ts   # Report labels + the descriptions CLIP compares
│   └── clip-text-embeddings.json  # Generated by npm run text-embeddings
├── scripts/
│   ├── backfill-embeddings.ts  # Re-embed old rows with CLIP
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

---

## Philosophy

ChairMate succeeds by taking something absurd — chair matching — with complete sincerity. The loading messages read like a scientific paper. The match result treats furniture kinship with the gravity of a blood test. The chair report uses Latin classifications.

The humor is in the contrast between the gravitas of the presentation and the complete insignificance of the subject matter.

The chairs matter. Act accordingly.

---

*ChairMate is not responsible for emotional attachment to furniture, unexpected international pen-pal relationships, or existential reflections about the nature of seating.*
