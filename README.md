# Work Diary

Eine moderne, offline-fähige Windows-Desktop-Anwendung zur Aufgabenverwaltung, entwickelt mit Electron, React und Shadcn/ui.

## Screenshot

![Work Diary Hauptansicht](screenshots/main-page.png)

## Features

*   **Daily View:** Organisiere deine Aufgaben in "To Do", "Wait" und "Done" Spalten.
*   **Drag & Drop:** Verschiebe Aufgaben intuitiv zwischen den Status und priorisiere sie per Drag & Drop.
*   **Fokus-Modus:** Ein minimalistischer Modus, der nur die wichtigste Aufgabe anzeigt, um Ablenkungen zu minimieren.
*   **Weekly View:** Übersicht über deine Aufgaben der Woche.
*   **Verlauf (History):** Durchsuche erledigte Aufgaben und stelle gelöschte Aufgaben wieder her.
*   **Markdown Support:** Nutze Markdown in Aufgabenbeschreibungen für Formatierung, Listen und Links.
*   **Tags:** Automatische Erkennung von Tags (z.B. `#projekt`) mit farblicher Hervorhebung.
*   **Always on Top:** Pinne das Fenster in den Vordergrund, um deine Aufgaben immer im Blick zu haben.
*   **Datensicherheit:** Alle Daten werden lokal gespeichert. Erstelle und lade Backups als JSON-Dateien.
*   **Modernes UI:** Dark Mode Design mit Shadcn/ui Komponenten und flüssigen Animationen.

## Technologie Stack

*   **Framework:** [React](https://react.dev/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **Desktop Runtime:** [Electron](https://www.electronjs.org/)
*   **Styling:** [TailwindCSS](https://tailwindcss.com/)
*   **UI Komponenten:** [Shadcn/ui](https://ui.shadcn.com/)
*   **Icons:** [Lucide React](https://lucide.dev/)
*   **Drag & Drop:** [@hello-pangea/dnd](https://github.com/hello-pangea/dnd)

## Installation & Entwicklung

Stelle sicher, dass [Node.js](https://nodejs.org/) installiert ist.

1.  **Repository klonen (oder Ordner öffnen):**
    ```bash
    cd work-diary
    ```

2.  **Abhängigkeiten installieren:**
    ```bash
    npm install
    ```

3.  **Entwicklungsserver starten:**
    Startet die App im Electron-Fenster mit Hot Module Replacement (HMR).
    ```bash
    npm run dev:electron
    ```

## Build (Executable erstellen)

Um eine installierbare `.exe` Datei oder eine portable Version für Windows zu erstellen:

```bash
npm run build:win
```

Die erstellten Dateien befinden sich im `dist` Ordner.

## Projektstruktur

*   `src/`: Quellcode der React-Anwendung.
    *   `App.jsx`: Hauptkomponente mit der gesamten Anwendungslogik.
    *   `components/ui/`: Wiederverwendbare UI-Komponenten (Buttons, Cards, Inputs, etc.).
    *   `index.css`: Globale Styles und Tailwind-Konfiguration.
*   `electron/`: Electron Main-Process Code.
    *   `main.js`: Einstiegspunkt für Electron, Fenster-Management und IPC-Kommunikation.
    *   `preload.js`: Preload-Skript für sichere Kommunikation zwischen Renderer und Main-Process.
*   `public/`: Statische Assets (Icons, etc.).

## Lizenz

Private Nutzung.
.
