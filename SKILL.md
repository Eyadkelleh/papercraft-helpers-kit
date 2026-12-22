---
name: papercraft-helpers-kit
description: Use when creating, extending, or placing nod.n8n.io-style 3D papercraft task objects (Three.js paper shader, SDF eyes, spring rig), building 16:9 "Aufgabe statt Berufsbezeichnung" principle slides, or embedding data-helper anchors on web pages, using the papercraft-helpers-kit repo.
---

# Papercraft Helpers Kit

1. Clone or open the `papercraft-helpers-kit` repo. Run `npm install`, plus `npx playwright install chromium` once.
2. Read `AGENTS.md` (rules and the 5-step recipe) and `DESIGN-SYSTEM.md` (tokens) before editing.
3. Put new objects in `helpers.config.js`: a `buildXxx()` builder plus a `HELPERS[]` entry with the 4 fields (`taskVerb`, `trigger`, `result`, `boundary`).
4. Guardrails:
   - Everyday objects only, no humans, no visible job titles.
   - Matte paper ramps via `makePart()`.
   - Eyes only via `createNodEyes`: `ink`, `ivory`, or `glow`.
   - Keep the shared renderer, the offscreen pause, and the reduced-motion fallback.
   - Slides show ≤4 objects per chain plus a Mensch·Freigabe gate. Web pages get 1 anchor per card.
5. Verify: run `npm run verify`, then actually look at `tmp/verify/*.png` at 2× DPR. You need 0 errors, 0 overflow, no clipping or z-fighting, and readable eye contrast.
6. Update `PRINZIP-KATALOG.md` and report with the screenshots.

Embed: `<div data-helper="<id>" data-size="96" data-state="idle"></div>` plus `mountAllAnchors()` from `mount-helper.js`.
