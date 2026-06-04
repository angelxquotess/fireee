# JARVIS FIRE 🔥 v1.1

App desktop futuristica AI che unisce le migliori funzioni di tre progetti JARVIS:
- `angelxquotess/ieieeee` — assistente vocale italiano offline
- `angelxquotess/FIRE` — pacchetto base
- `dexter-666/JARVIS-IA` — UI olografica + integrazione profonda Windows

## ✨ Funzionalità

### 🎨 UI olografica
- **Orbo centrale reattivo** (canvas) che pulsa con la voce e i comandi
- **Doppio tema**: cyan futuristico ↔ oro (stile Age of Ultron)
- Glassmorphism, griglia animata, particelle, boot animato

### 🌍 Globo 3D
- Three.js + globe.gl, texture notturna, atmosfera neon
- `mostrami new york` → fly-to + meteo + Wikipedia

### 🎙 Voce
- **STT italiano** (Web Speech API)
- **TTS stile JARVIS** (en-GB pitch basso)
- **Tasto `Insert`** globale → attiva mic istantaneamente (ovunque)
- **Doppio clap** → toggle HUD dalla tray

### 🎛 Controllo sistema Windows
- Volume su/giù/muto (via PowerShell SendKeys)
- Media play/pause/next/prev
- Blocco PC
- Auto-startup Windows (toggle dalla UI o dal tray)
- Cartelle rapide: Desktop / Documenti / Download / Immagini / Musica / Video
- Stat reali: CPU core, RAM usata/totale

### 🧠 AI
- **Ollama locale** (`localhost:11434`, modello `llama3.2:3b`) — gratis, privato
- Intent recognition italiano integrato (timer, calc, meteo, città, note, search…)

### 📡 Comms unificate (un solo messaggio → 4 canali)
- ✉ Email (mailto)
- 💬 WhatsApp Web
- ✈ Telegram share
- 🎮 Discord

### 📺 YouTube invisibile
- `metti su youtube bohemian rhapsody` → riproduce in iframe nascosto in background

### 🛠 Strumenti
- 🧮 Calcolatrice (vocale + touch)
- ⏲ Timer multipli con avviso vocale
- 📝 Note persistenti (localStorage)
- 🚀 Quick app launcher (Spotify, YouTube, Gmail, GitHub, ChatGPT…)

## ⌨ Shortcut

| Tasto | Azione |
|---|---|
| `Insert` | Attiva microfono istantaneo (anche con app in tray) |
| `Ctrl+Alt+J` | Toggle HUD |
| `Ctrl+Shift+Space` | Toggle HUD |
| **Doppio clap** | Toggle HUD (con permesso microfono) |
| Click tray icon | Toggle HUD |

## 🚀 Setup

### Requisiti
- Windows 10/11
- [Node.js 18+](https://nodejs.org)
- (Opzionale ma raccomandato) [Ollama](https://ollama.com/download) + `ollama pull llama3.2:3b`

### Sviluppo
```cmd
cd jarvis-app
npm install
npm start
```

### Build .EXE
```cmd
npm run dist
```

Output in `dist/`:
- `JARVIS FIRE Setup 1.0.0.exe` — installer NSIS
- `JARVIS FIRE 1.0.0.exe` — portable

## 🎙 Comandi vocali principali

```
mostrami new york            → globo + meteo + info
meteo a tokyo
che ore sono / che giorno è
timer 5 minuti
calcola 25 per 4
annota comprare il latte
leggi le mie note
apri spotify / youtube / chatgpt
apri cartella documenti / download
cerca tutorial python
riproduci bohemian rhapsody             → Spotify
riproduci imagine dragons su youtube    → YouTube invisibile
stop youtube
alza volume / abbassa volume / muto
blocca pc
tema oro / tema cyan
aiuto
```

Per chat libera: serve Ollama in esecuzione locale.

## 🏗 Architettura

- **Electron** = wrapper desktop + IPC sicuro (contextIsolation)
- **HTML/CSS/JS vanilla** = HUD (nessun build step pesante)
- **Three.js + globe.gl** via CDN = globo 3D
- **Web Speech API** = STT (it-IT) + TTS (en-GB JARVIS)
- **Web Audio API** = doppio clap detector
- **Open-Meteo + Wikipedia REST** = dati città/meteo (no API key)
- **Ollama** = LLM locale opzionale
- **Node `os`/`child_process`** (preload IPC) = stat sistema + volume + lock

## 📜 Licenza

MIT — usalo, modificalo, distribuiscilo.
