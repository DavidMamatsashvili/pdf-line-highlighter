# PDF Line Highlighter

A lightweight Chrome extension for reading PDF documents one line at a time. It highlights the current line, keeps it centered in view, and lets you move through a document with the keyboard.

## Features

- Open a PDF from your computer.
- Open a PDF from the active browser tab with the extension button.
- Move forward with <kbd>Tab</kbd> and backward with <kbd>Shift</kbd> + <kbd>Tab</kbd>.
- Click any line to continue reading from that position.
- Continue across pages automatically.
- Page controls, zoom controls, reset-to-start, and a dark theme.
- Works locally in the browser; uploaded PDFs are not sent to a server.

## Install locally

1. Download or clone this repository.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Choose **Load unpacked**.
5. Select this project folder (`pdf-line-highlighter`).

The **PDF Line Highlighter** extension will now appear in the toolbar. Pin it if you want quick access.

## How to use

### Read a local file

1. Click the extension icon, or open `index.html` from the unpacked extension.
2. Select **Open PDF**.
3. Choose a PDF, then use <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> to follow the highlighted line.

### Read a PDF already open in Chrome

1. Navigate to the PDF in Chrome.
2. Click the extension icon.
3. The extension replaces that tab with the reader and loads the PDF. Use the browser Back button to return to the original PDF.

## Development

No build step or package installation is required. The project is plain HTML, CSS, and JavaScript, with a bundled copy of [PDF.js](https://mozilla.github.io/pdf.js/) for rendering and text extraction.

After changing the extension files, return to `chrome://extensions` and click the reload button for this extension.

## Project structure

```
|-- manifest.json          # Chrome Extension (Manifest V3) configuration
|-- background.js          # Opens and fetches PDFs from the current tab
|-- index.html             # Reader interface
|-- script.js              # PDF rendering and line-navigation logic
|-- styles.css             # Reader styling and responsive layout
`-- lib/                   # Bundled PDF.js library and worker
```

## Permissions

- `tabs` - identifies the current tab when the extension button is clicked.
- `http://*/*` and `https://*/*` - allows the extension to fetch a PDF from the current webpage.

These permissions are used only to load the PDF into the reader. The extension has no backend or analytics.

## Notes

Line navigation relies on the text layer available in a PDF. Scanned/image-only PDFs, or PDFs with unusual text encoding, may not expose selectable lines reliably.

## License

No license has been specified yet. Add a license file before distributing or accepting outside contributions.
