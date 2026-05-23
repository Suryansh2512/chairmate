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
User uploads chair photo
        ↓
POST /api/upload
        ↓
1. Parse multipart form (formidable)
2. Upload image → Supabase Storage
3. Generate embedding (color histogram or CLIP)
4. Store chair + embedding → PostgreSQL
5. Find similar chairs (cosine similarity)
6. Return top 5 matches + analysis
        ↓
Match screen renders
```

---

## Embedding Pipeline

### Demo Mode (default)
Uses a 128-dimensional color histogram vector:
- 32 bins each for R, G, B channels + 32 luminance bins
- Works without any external API
- Matches chairs by color profile (surprisingly effective for plastic chairs)

### Production Mode
Replace `generateEmbedding()` in `lib/embeddings.ts` with CLIP:

**Option A — @xenova/transformers (free, on-device)**
```bash
npm install @xenova/transformers
```
Uncomment the `generateCLIPEmbedding` path in `lib/embeddings.ts`.

**Option B — Replicate API (easiest)**
```typescript
const response = await fetch('https://api.replicate.com/v1/predictions', {
  method: 'POST',
  headers: { Authorization: `Token ${process.env.REPLICATE_API_TOKEN}` },
  body: JSON.stringify({
    version: 'openai/clip:...',
    input: { image: imageUrl }
  })
})
```

**Option C — OpenAI embeddings with vision**
Generate a description via GPT-4V, then embed the description.

### pgvector (production similarity search)
1. Enable pgvector in Supabase: `CREATE EXTENSION vector`
2. Change `embedding TEXT` → `embedding vector(512)` in the schema
3. Uncomment the `find_similar_chairs` function in `supabase-setup.sql`
4. The API route will automatically use it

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
│   └── GlobalGallery.tsx  # Scrolling global chair registry
├── lib/
│   ├── supabase.ts        # Supabase client
│   ├── types.ts           # Types, constants, loading messages
│   ├── embeddings.ts      # Image embedding pipeline
│   └── chairAnalysis.ts   # Chair personality analysis
├── styles/
│   └── globals.css        # Grain texture, animations, typography
├── supabase-setup.sql     # Database schema + RLS
└── .env.local.example     # Environment template
```

---

## Customization

### Loading messages
Edit `LOADING_MESSAGES` in `lib/types.ts`. The more absurdly specific, the better.

### Chair analysis
Edit `analyzeChair()` in `lib/chairAnalysis.ts` to change chair personality traits, eras, and scientific classifications.

### Countries
Add more countries to `SAMPLE_COUNTRIES` in `lib/types.ts`.

---

## Demo Mode

If no Supabase credentials are configured, the app falls back to:
- Mock match results from `generateMockResult()` in `pages/index.tsx`
- Sample chairs from `picsum.photos` in `GlobalGallery.tsx`
- Full UI experience, no backend required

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
