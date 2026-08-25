# SlateCast Studio

SlateCast Studio is a browser-based whiteboard recorder for sketching through an idea, moving between a few slides, and exporting a short walkthrough without a backend.

The app uses browser APIs directly instead of a UI framework or recording service. This keeps the project easy to run locally and makes the drawing and recording flow straightforward to inspect.

## Features

- Pen, line, rectangle, and eraser tools
- Multiple in-memory slides
- Plain, grid, and dotted canvas backgrounds
- Adjustable stroke color and width
- Optional camera overlay
- Optional microphone audio
- WebM recording through `MediaRecorder`
- Teleprompter with adjustable scroll speed
- Local-only workflow; notes and recordings are not uploaded anywhere

## Tech stack

- Modern JavaScript (ES modules)
- HTML and CSS
- Canvas API
- MediaDevices API
- MediaRecorder API
- Node.js for the zero-dependency development server and repository checks

## Run locally

The project has no third-party runtime or development dependencies. Node.js 20 or newer is enough.

```bash
npm run dev
```

Then open:

```text
http://127.0.0.1:5173
```

Run the source and repository checks with:

```bash
npm run check
```

## Project structure

```text
src/
├── camera.js          # camera stream lifecycle
├── main.js            # application state and UI wiring
├── patterns.js        # canvas background renderer
├── recorder.js        # recording compositor and MediaRecorder flow
├── state.js           # slide creation helpers
├── teleprompter.js    # teleprompter behavior
├── whiteboard.js      # drawing surface and pointer handling
└── styles.css
scripts/
├── check.mjs          # syntax and repository hygiene checks
└── server.mjs         # small local development server
```

## Browser permissions

Camera and microphone permissions are requested only when the matching options are enabled. Recording support depends on `MediaRecorder` and `HTMLCanvasElement.captureStream()`.

Chromium-based desktop browsers currently provide the most predictable experience.

## Screenshot

Add a current application screenshot before using the repository in a portfolio:

```md
![SlateCast Studio](docs/slatecast-studio.png)
```

## Current limitations

- Slides are stored in memory and reset when the page refreshes.
- Recordings are exported as WebM because browser-native format support differs across browsers.
- The camera overlay has a fixed layout and no background effects.
- The editor is desktop-first rather than mobile-first.

## License

MIT. See [LICENSE](LICENSE).
