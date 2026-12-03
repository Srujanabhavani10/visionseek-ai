# VisionSeek AI

VisionSeek AI is a local studio for finding a moment inside a video. It transcribes speech, captions sampled frames, and ranks both with embeddings so a short description can move the playhead to the right time.

Processing stays on the machine that runs the app. Videos are not sent to a hosted model API.

## Features

- Upload mp4, mov, webm, mkv, or m4v files up to 700 MB
- Timestamped speech transcription
- Natural-language captions for frames sampled on a chosen interval
- Semantic search across what was said and what was on screen
- Click a result to seek the player
- A library of more than one video, with indexing progress and delete

## Screenshots

The empty studio:

![VisionSeek studio before a video is added](docs/screenshots/studio.png)

A video after indexing, with its moments beside the player:

![Indexed video and moment list](docs/screenshots/moments.png)

A meaning search, and the playhead after choosing a match:

![Search results for a spoken phrase](docs/screenshots/search.png)

## Architecture

```mermaid
flowchart LR
  upload[Upload] --> media[FFmpeg audio and frames]
  media --> speech[faster-whisper transcript]
  media --> scenes[BLIP frame captions]
  speech --> moments[Moment records]
  scenes --> moments
  moments --> vectors[MiniLM embeddings]
  vectors --> disk[Local library]
  query[Search text] --> rank[Cosine rank]
  disk --> rank
  rank --> player[Seek the player]
```

Speech segments are the main moments. Each one keeps the nearest frame caption. Frames that never attach to speech stay in the index as visual moments, so a quiet scene can still be found.

The browser talks only to the FastAPI process. Vite proxies `/api` during development. Embeddings and media live under `backend/data/`, which is not committed.

## Stack

- React, TypeScript, Vite
- Python, FastAPI
- FFmpeg for audio and stills
- faster-whisper for speech
- Salesforce BLIP for frame captions
- sentence-transformers MiniLM and a NumPy cosine index

## Requirements

- Python 3.12
- Node.js 18 or newer
- FFmpeg and FFprobe on `PATH`

Python 3.14 on Windows cannot install the Hugging Face `tokenizers` wheel this stack needs. Use 3.12. [uv](https://docs.astral.sh/uv/) can install that interpreter without replacing the system Python:

```powershell
uv python install 3.12
```

## Setup

From the repository root:

```powershell
uv venv backend\.venv --python 3.12
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
```

```powershell
cd frontend
npm install
```

Start the API:

```powershell
cd backend
.\.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

Start the interface in a second terminal:

```powershell
cd frontend
npm run dev
```

Open http://localhost:5173.

The first indexing run downloads the Whisper, BLIP, and MiniLM weights. Later videos reuse that cache. Indexing is single-threaded so the models are not loaded twice at once.

Optional environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VISIONSEEK_WHISPER_MODEL` | `base` | faster-whisper model size |
| `VISIONSEEK_CAPTION_MODEL` | `Salesforce/blip-image-captioning-base` | Frame caption model |
| `VISIONSEEK_EMBED_MODEL` | `sentence-transformers/all-MiniLM-L6-v2` | Embedding model |
| `VISIONSEEK_DATA` | `backend/data` | Where the library is stored |

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | FFmpeg availability and library size |
| `GET` | `/api/library` | Videos newest first |
| `POST` | `/api/library` | Multipart upload. Fields: `file`, `frame_interval` |
| `GET` | `/api/library/{id}` | One video and its indexing status |
| `DELETE` | `/api/library/{id}` | Remove a finished or failed video |
| `GET` | `/api/library/{id}/stream` | Video bytes, including range requests |
| `GET` | `/api/library/{id}/frames/{name}` | One sampled JPEG |
| `GET` | `/api/library/{id}/moments?q=&limit=` | Timeline, or ranked matches when `q` is set |
| `GET` | `/api/jobs/{id}` | Indexing job snapshot |

Statuses move through `queued`, `preparing`, `transcribing`, `captioning`, `indexing`, and `ready`. A failed job stores a short error on the video.

## Tests

```powershell
cd backend
.\.venv\Scripts\python -m unittest discover -s tests -t .
```

The tests cover moment assembly, cosine ranking, and FFmpeg frame sampling. They do not download the speech or vision models.

## Layout

```text
backend/app/        API, indexing pipeline, and search
backend/tests/      Unit tests
frontend/src/       React studio
docs/screenshots/   Interface captures
NOTICES.md          Dependency and model licences
```

## Licence

The source of VisionSeek AI is released under the MIT licence. Copyright (c) 2026 Srujana Bhavani. See `LICENSE`.

Dependencies, model weights, fonts, and FFmpeg keep their own licences. See `NOTICES.md`. Those notices are not removed when this project is shared.
