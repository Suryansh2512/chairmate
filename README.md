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
| Embeddings | Color histogram (demo) / CLIP (production) |
| Similarity | Cosine similarity / pgvector |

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
3. Colour histogram embedding from the decoded pixels
4. Upload image → Supabase Storage
5. Store chair + embedding → PostgreSQL
6. Compare against the 500 newest chairs that have an embedding (cosine similarity)
7. Return top 5 matches + analysis
        ↓
Match screen renders
```

---

## Embedding Pipeline

### Current: colour histogram
`processImage()` in `lib/analysis.ts` decodes the photo, shrinks it to 64×64 and builds a
128-number vector: 32 bins each for R, G, B and luminance.

Be honest about what this does: it compares the **colours of the whole photo**, not the
shape of the chair. The background dominates. A red chair on a beige wall matches a blue
chair on a beige wall better than the same red chair on a dark floor.

The "chair report" (type, era, scores, owner) is picked from a hash of the pixels. Same
photo gives the same report; a different photo of the same chair gives a different one.

### Upgrade: CLIP embeddings
To match by what the chair actually looks like, replace the embedding in
`processImage()` with a CLIP image embedding (for example via Replicate, or
`@xenova/transformers` if your server has the memory). See DEPLOY.md, Part 3.
CLIP vectors are 512 numbers, so `parseEmbedding()` and the SQL column size must change too.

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
│   └── analysis.ts        # Image decoding, embedding, chair report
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
Edit `analyzeFromHash()` in `lib/analysis.ts` and the `CHAIR_TYPES`, `ERAS`, `SCI_NAMES` and `LIKELY_OWNERS` lists in `lib/types.ts`.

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
