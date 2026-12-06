# Repository Guidelines

## Project Structure & Module Organization

Quay Tên is a static Vietnamese name picker. All source files and media live in the repository root.

- `index.html` defines the interface and loads the styles and scripts.
- `app.js` handles the canvas wheel, participant list, winner decisions, history, and browser storage.
- `audio.js` defines `SpinAudio` and the synthesized tracks.
- `styles.css` contains the base layout and responsive rules. `tet.css` and `tet.js` supply the Tết theme and canvas decorations. `seasonal.css` styles Trung thu and Giáng sinh.
- Media files include the bundled `co-gai-m52.mp3` recording and `anh.png`.

## Local Development & Syntax Checks

To run the site from source, execute `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open `http://127.0.0.1:8000/`.

Run `node --check app.js`, `node --check audio.js`, and `node --check tet.js` to catch JavaScript syntax errors before opening the app.

## Coding Style & Naming Conventions

Use two-space indentation in HTML, CSS, and JavaScript. Match the JavaScript style with double-quoted strings, semicolons, camelCase functions and variables, and PascalCase classes. Use kebab-case for HTML IDs and CSS classes, such as `wheel-hub`. Save files as UTF-8 and keep user-facing text in Vietnamese.

Keep `audio.js` and `tet.js` ahead of `app.js` in the deferred script order. When changing `quay-ten.v1` in local storage, check that existing drafts and history still load.

## Testing Guidelines

Use manual browser checks for behavior changes.

- Enter Vietnamese names one per line. Check sorting, shuffling, and the empty-list state.
- Spin with the button and Space. Confirm the pointer matches the winner, exercise both keep and remove, and reload to verify the list, history, and settings persist.
- For visual or audio changes, check the affected themes at desktop and mobile widths. Verify that decorations start and stop with theme changes, or test mute, preview, and MP3 playback as applicable.

## Commit & Pull Request Guidelines

Use short, imperative commit summaries such as `Fix winner removal after reload`. In pull requests, describe the behavior change, record the browser checks you ran, link a related issue when available, and attach screenshots for visible changes.
