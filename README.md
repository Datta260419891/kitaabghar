# KitaabGhar

A free PDF and comic book reader that runs in the browser. Page-turn reading, bookshelf, bookmarks and search. Your files stay on your device; nothing is uploaded.

Live site: https://kitaabghar.surge.sh

## Features
- Open PDF files and read them with a book-style page flip
- Bookshelf, bookmarks and in-book search
- Installable on iPhone (Share, then Add to Home Screen); works offline after first load (service worker)
- Static site: plain HTML, CSS and JavaScript, no build step. Open `index.html` through any static server.

## Libraries and licences
| Library | Licence | Files |
|---|---|---|
| PDF.js | Apache-2.0 | `lib/pdf.min.js`, `lib/pdf.worker.min.js` (licence: `lib/pdfjs-LICENSE.txt`) |
| JSZip | MIT | `lib/jszip.min.js` (licence: `lib/jszip-LICENSE.txt`) |
| StPageFlip | MIT, with a small drag-threshold modification | `lib/page-flip.js` (licence: `lib/pageflip-LICENSE.txt`) |

This repository has no project licence yet. The owner has not chosen one.

---
Prepared and designed by Crackexam.co.in Team (https://crackexam.co.in)
