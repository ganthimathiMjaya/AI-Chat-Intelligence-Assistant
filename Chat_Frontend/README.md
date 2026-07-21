# Chat With Your Docs — Frontend

UI for the RAG backend (separate repo: `Chat_Backend`). Upload a document, ask questions
about it, and see the exact passage each answer came from.

## What it does

- Drag-and-drop file upload with live status (embedding… / ready / failed)
- Chat interface for asking questions
- Each answer shows citation pills below it (source file, chunk, similarity score) —
  click one to expand the actual excerpt it came from
- Backend connection indicator, since the app needs the backend running to be useful
- Clear empty state and a distinct "no info found" state

## Design notes

Wanted this to feel less like a generic AI chatbot and more like a research tool, since the
whole point of RAG is showing your work, not just giving an answer. Went with a "reading
room" theme — deep ink + warm paper, emerald for grounded answers, brass for citations. A
serif (Fraunces) for headings, plain sans for the chat itself.

The one real design decision here is the citation pills expanding into excerpt cards on
click — didn't want sources to be a footnote nobody reads, so the actual passage is one
click away instead of just a filename.

## Stack

React (Vite) + DevExtreme (FileUploader, TextArea, Button, ProgressBar), restyled to match
the theme above.

Note: DevExtreme is a licensed component library, not free/open-source — fine for
development and demos, but shows a trial watermark after 30 days without a license. Used it
on purpose since it's part of my day-to-day stack.

## Running it

Backend needs to be running first (see `Chat_Backend`'s README).

```bash
npm install
npm run dev   # http://localhost:5173
```

Backend URL is hardcoded to `http://localhost:4000` in `src/api.js` — would move this to an
env variable for anything beyond local dev.

## With more time

- Env variable for the backend URL instead of hardcoding it
- Stream answers instead of waiting for the full response
- Persist chat history (currently resets on refresh, same as the backend's in-memory store)
- Retry action for failed uploads
- Accessibility pass — keyboard nav on citation pills, ARIA live region for new messages
