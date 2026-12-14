# Margin

Margin is a personal PDF reader for desktop and iPhone. Import a PDF, turn pages with the arrows or a swipe, and select text to highlight it. Open a saved highlight to return to its page. Pinch on the PDF or use the zoom buttons. Use the mouse wheel to scroll vertically. Hold Ctrl or Cmd while rolling the wheel over the PDF to zoom around the cursor. When the page extends beyond the viewer, left-drag to pan or hold Shift while dragging to select text.

## Run locally

Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

## Preview on a phone while developing

Connect your phone and laptop to the same trusted Wi-Fi network. Run the Vite development server on the laptop's Wi-Fi address (shown under Wi-Fi in `ipconfig`):

```powershell
npm run dev -- --host 192.168.1.15 --port 5173 --strictPort
```

Replace `192.168.1.15` with the laptop's current address, then open `http://192.168.1.15:5173/` in your phone browser. Keep the development server running. Vite updates the preview as you save changes, and you can refresh from the phone if needed.

The phone preview uses its own local library. Use an HTTPS production build to try service worker and offline PWA behavior.

## Install on iPhone

```sh
npm run build
```

Host the contents of `dist/` on an HTTPS static site. In Safari on your iPhone, open the site and choose **Share → Add to Home Screen**. Leave **Open as Web App** enabled if Safari shows that switch. The production build caches the reader to support offline use after the first successful load.

PDFs, progress, and highlights stay in the reader's local browser storage. Each device or browser profile has its own library and progress. Highlights are stored in Margin and require selectable PDF text. Image-only scans can be read and resumed but need a text layer before highlighting.

## Source layout

- `src/App.tsx` and `src/components/` compose the reader, library, page controls, and highlight palette.
- `src/hooks/` owns document loading, page navigation, selection, and highlight state.
- `src/pdf/` integrates PDF.js and keeps rendering, text selection, and page turn logic separate from the UI.
- `src/storage/` owns IndexedDB for PDFs and highlights, and localStorage for reading position.
- `src/model.ts` defines the shared types. Run `npm run typecheck` to check them. The production build also runs this check.

The host serves static assets only. Imported files are read as bytes in the browser. PDF parsing, rendering, formatting, and annotation all happen on the device.

## Manage the library

Use the trash icon beside a book title and confirm to delete it from the library. Your original PDF stays on the device, and progress and highlights are available if you reimport the same PDF. Right-click a book or use its three-dot button to rename it.

In supported desktop browsers, select **Rename the original PDF too** and choose the PDF’s folder. Margin checks that the original matches the imported PDF and verifies the new copy before removing the old filename. The operation stays on the device. Other browsers can rename the library title.

## Reading sidebar and mobile crop

- **Contents** shows chapter and section links included in the PDF.
- **Bookmarks** saves a page with an optional note. You can revisit, edit, or remove it from the sidebar.
- **Notes** lists notes attached to selected text or an area of the page. Hover or tap the marked spot to read the note.
- **Export Markdown** downloads this book's highlights, bookmark notes, and page notes with page numbers.
- On a phone, use **View options → Crop side margins** to enlarge the reading area. Choose how much to trim from each side, or choose **Off**. Margin remembers the setting per book.

## Homepage walkthroughs

The homepage uses shadcn/ui components from `src/components/ui/`. Its silent MP4 walkthroughs play when they come into view and are served locally from `public/showcase/`. To regenerate them on Windows, install Pillow and run `python scripts/make-home-demos.py` with FFmpeg on your PATH, or set `MARGIN_FFMPEG` to its executable path.
