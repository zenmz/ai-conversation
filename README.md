# AI Conversation

Aplikasi latihan percakapan bahasa Inggris dengan AI menggunakan Next.js, Prisma, dan OpenRouter.

## Fitur

- 💬 Percakapan real-time dengan AI
- 🎤 Voice input dengan Whisper STT
- 🔊 Text-to-Speech untuk respons AI
- 📝 Riwayat percakapan tersimpan di SQLite

## Prerequisites

- Node.js 18+
- [Whisper](https://github.com/openai/whisper) (untuk Speech-to-Text)
- ffmpeg (untuk konversi audio)
- OpenRouter API Key

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment

Copy file `.env.example` ke `.env`:

```bash
cp .env.example .env
```

Edit `.env` dan isi konfigurasi:

```env
# Database (SQLite) - tidak perlu diubah
DATABASE_URL="file:./dev.db"

# OpenRouter AI (WAJIB)
OPENROUTER_API_KEY="your-openrouter-api-key"
OPENROUTER_MODEL="meta-llama/llama-3.3-70b-instruct:free"

# Whisper STT
WHISPER_MODEL="base"
WHISPER_LANGUAGE="en"

# TTS Engine (say untuk macOS, piper untuk Linux)
TTS_ENGINE="say"
```

### 3. Setup Database

```bash
npx prisma generate
npx prisma db push
```

### 4. Jalankan Aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

## Cara Penggunaan

1. Klik **"+ New Conversation"** untuk memulai percakapan baru
2. AI akan menyapa Anda dengan pesan pembuka
3. Klik tombol **mikrofon** untuk merekam suara Anda
4. Klik lagi untuk berhenti merekam dan mengirim pesan
5. AI akan merespons dengan teks dan audio

## Environment Variables

| Variable | Wajib | Default | Keterangan |
|----------|-------|---------|------------|
| `DATABASE_URL` | Ya | `file:./dev.db` | Path ke SQLite database |
| `OPENROUTER_API_KEY` | Ya | - | API key dari [OpenRouter](https://openrouter.ai/) |
| `OPENROUTER_MODEL` | Tidak | `meta-llama/llama-3.3-70b-instruct:free` | Model AI yang digunakan |
| `WHISPER_MODEL` | Tidak | `base` | Model Whisper (tiny, base, small, medium, large) |
| `WHISPER_LANGUAGE` | Tidak | `en` | Bahasa untuk STT |
| `TTS_ENGINE` | Tidak | `say` | Engine TTS (say/piper) |

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: SQLite dengan Prisma ORM
- **AI**: OpenRouter API
- **STT**: OpenAI Whisper
- **TTS**: macOS `say` / Piper

## Troubleshooting

### Error: Whisper not found

**macOS (Homebrew)**
```bash
brew install whisper-cpp
```
> ⚠️ Jika menggunakan `whisper-cpp`, ubah command di `src/lib/stt.ts` dari `whisper` ke `whisper-cpp`

**Linux / macOS (pip)**
```bash
pip install openai-whisper
```

**Linux (snap)**
```bash
sudo snap install whisper
```

### Error: ffmpeg not found

**macOS**
```bash
brew install ffmpeg
```

**Linux (Ubuntu/Debian)**
```bash
sudo apt install ffmpeg
```

**Linux (Fedora)**
```bash
sudo dnf install ffmpeg
```

### Error: TTS tidak berfungsi (Linux)

Di Linux, gunakan **Piper TTS** sebagai pengganti `say`:

1. Install [Piper](https://github.com/rhasspy/piper)
2. Download model dari [Piper Voices](https://github.com/rhasspy/piper/blob/master/VOICES.md)
3. Update `.env`:
   ```env
   TTS_ENGINE="piper"
   TTS_MODEL_PATH="/path/to/piper/model.onnx"
   ```

### Error: OpenRouter API
- Pastikan `OPENROUTER_API_KEY` sudah diisi dengan benar
- Cek saldo kredit di [OpenRouter Dashboard](https://openrouter.ai/)

## License

MIT
