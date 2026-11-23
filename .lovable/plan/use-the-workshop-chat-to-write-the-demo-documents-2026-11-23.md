# Use the workshop chat to write the demo documents

## Current behaviour
No. Today "Request demo documents" fills a fixed template from the submitted brief. Messages you type in the workshop chat are saved but never used in the document.

## What changes
1. **AI reads the chat** – when you press "Request demo documents", the AI reads your submitted brief plus the whole workshop conversation.
2. **New document section "Agreed in chat"** – the AI lists the requests, changes and questions you raised (for example "add LED lighting", "deliver before March", "prefers darker oil"), each marked as either *included as a note* or *needs a real workshop check*.
3. **Prices stay fixed** – the sample price, 50% deposit and lead time keep using the existing rules. The AI can't change numbers or claim something is possible.
4. **Shown everywhere** – the new section appears in the on-screen document and the downloadable PDF, and the workshop reply mentions what it picked up from the chat.
5. **If the AI fails** – the document is still created from the brief, with a note that chat notes couldn't be added.
6. **Stays a demo** – same "simulated, not a real offer" labels.

## Technical details
- New server function `summariseWorkshopChat` (Lovable AI Gateway, default model, Responses API streamed, strict JSON schema `{ notes: {text, status: 'note'|'needs-check'}[] }`), input = submitted snapshot + `workshopChat`.
- `demoQuotation` gets `chatNotes?` saved with the quotation; `quotationLines` adds the "AGREED IN CHAT" block.
- Gateway errors follow existing handling (402/429 messages, fallback to brief-only document).
- Tests: prices/deposit unchanged when notes exist; notes render in document lines; fallback when summary missing.
