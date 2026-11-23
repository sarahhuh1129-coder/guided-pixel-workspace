# Marketplace gap implementation

## Workshop reply and document demo
- [x] Add simulated workshop replies using the submitted brief.
- [x] Generate, review, accept and download clearly labelled demo quotation PDFs.
- [x] Verify the complete chat-to-document journey and saved state.

## Room-based AI preview
- [x] Use the uploaded room photo and current 3D snapshot for every new AI preview.
- [x] Keep the 3D model mounted across preview switches and refresh image history when the model or photo changes.
- [ ] Verify a real signed-in room-image generation and refreshed history.

## Customer sidebar
- [x] Add collapsible navigation for new projects, saved projects and workshop chats.
- [x] Add a saved-project list and an honest workshop-chat empty state; no messaging changes.

## Current stage: daily image allowance and customer sign-in
- [x] Add Google / Lovable sign-in without blocking the existing configurator.
- [x] Enforce a shared five-image daily allowance on both image endpoints.
- [x] Show usage, daily reset and exhaustion dialog; test access and concurrent requests.

## Subsequent stages
 - [x] Demo: select one available workshop in review, recheck it, and open a project-specific local workshop chat.
1. Shared projects, secure photos, consumer/workshop/moderator permissions and review queue.
2. Workshop enquiries, formal quotes, revisions, conversations and single-workshop award.
3. Agreed design, contract terms, correction workflow and both signatures.
4. Deposit checkout, payment confirmation and production/delivery tracking.
5. Refund evidence, AI recommendations, human appeals and authorised refunds.
6. Full journey and failure-path validation.

## Decisions needed before later stages
- Deposit: 50% of the lower quote bound for every order (confirmed).
- Daily allowance: only completed images count; reserve capacity during generation and release confirmed failures (confirmed).
- Payment provider, marketplace payout arrangements and reviewed platform legal terms are needed before live payments/contracts.
