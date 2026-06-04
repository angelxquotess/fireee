# JARVIS FIRE 🔥

**Tutto il contenuto del .zip:**

```
jarvis-app/
├── main.js          # Electron main process (window + tray + global shortcut)
├── preload.js       # IPC bridge sicuro
├── index.html       # HUD JARVIS (struttura)
├── styles.css       # Stile futuristico neon cyan
├── app.js           # Logica: globo 3D, voce, doppio clap, intent, Ollama
├── package.json     # Dipendenze Electron + config build
└── README.md        # Istruzioni
```

## ⚡ INSTALLAZIONE RAPIDA (Windows)

### 1. Installa Node.js
Scarica da https://nodejs.org (versione LTS).

### 2. Estrai il zip ed entra nella cartella
```cmd
cd jarvis-app
```

### 3. Installa dipendenze
```cmd
npm install
```

### 4a. Avvia in modalità sviluppo
```cmd
npm start
```

### 4b. Compila il .EXE
```cmd
npm run dist
```

Trovi gli eseguibili in `dist/`:
- `JARVIS FIRE Setup 1.0.0.exe` — installer
- `JARVIS FIRE 1.0.0.exe` — portable

## 🧠 Ollama (per chat AI libera, gratis, locale)

1. Installa https://ollama.com/download
2. `ollama pull llama3.2:3b`
3. Lascialo in background — JARVIS lo rileva automaticamente.

## 🎙 Comandi principali

- `mostrami new york` → vola sul globo, meteo, info
- `meteo a tokyo` → meteo + info città
- `che ore sono` / `che giorno è`
- `timer 5 minuti`
- `calcola 100 diviso 4`
- `annota comprare il latte` / `leggi le mie note`
- `apri spotify` / `apri youtube` / `apri chatgpt`
- `cerca tutorial python`
- `riproduci bohemian rhapsody` → apre Spotify
- `aiuto`

## 👏 Doppio Clap

Quando l'app è nel system tray (icona in basso a destra), batti due volte le mani: l'HUD si riapre. Funziona finché il microfono è autorizzato.

## ⌨ Shortcut globali

- `Ctrl+Alt+J` — toggle HUD
- `Ctrl+Shift+Space` — idem

Buon divertimento, signore. 🔥
