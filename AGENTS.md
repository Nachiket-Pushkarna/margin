# Margin project instructions

- Work in D:\Margin. Use C: only when the user explicitly asks.
- Use React and strict TypeScript for application code. Keep props, browser storage records, and PDF integration typed.
- Keep components small and reusable. Put browser and PDF logic in focused hooks or modules, separate from presentation. Keep IndexedDB and reading-position persistence in the storage layer.
- Keep all user data and processing in the browser. Read PDFs from the local file picker, and parse, render, annotate, and format them locally. Never upload PDF files, text, highlights, or reading progress, and do not add server processing, cloud storage, accounts, sync, or telemetry.
- Hosting may serve the static PWA, sample PDF, and PDF.js assets. The reader must work offline after initial caching.
- Preserve existing on-device libraries, reading positions, and highlights when changing storage code.
