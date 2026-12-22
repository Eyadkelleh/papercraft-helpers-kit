# papercraft-helpers-kit

**12 lebendige 3D-Papercraft-Helfer + Engine + Agent-Blueprint.** Jedes Objekt steht für genau *eine* wiederkehrende Aufgabe – kein Jobtitel, kein Mensch. Das Repo ist gleichzeitig lauffähiges Starter-Kit und Anleitung, mit der ein Agent (Cursor, Claude Code, Codex, Grok Bot) auf einen Befehl neue Objekte, Sets oder Keynote-Folien in derselben Qualität baut.

![Set 1](docs/previews/set1-overview.png)
![Set 2](docs/previews/set2-overview.png)
![Prinzip & Ketten](docs/previews/prinzip-ketten.png)
![Close-up / Inspector](docs/previews/closeup-inspector.png)

## Was drin ist

| Datei | Rolle |
|---|---|
| `paper-shader.js` | Matter Papier-Shader: 4-Stop-Farbrampe, prozedurales Korn, Falzkanten, Dual-Gauss-Kontaktschatten |
| `nod-eyes.js` | GLSL-SDF-Augen (vertikale Ovale, `fwidth()`-AA, wandernder Catchlight; Modi `ink` / `ivory` / `glow`) |
| `spring-rig.js` | Federphysik-Rig: `idle`, `thinking`, `working`, `done`, `poke`, Cursor-Look-at |
| `helpers.config.js` | Theme, Paper-Ramps, alle 12 Objekt-Builder + 4-Felder-Daten + Praxis-Ketten |
| `mount-helper.js` | `mountHelper()` / `mountAllAnchors()`: Offscreen-Pause, Reduced-Motion, `.glb`-Hook |
| `index.html` | Demo: `?view=set1`, `?view=set2`, `?view=prinzip` (16:9 Keynote-Folie) |
| `PRINZIP-KATALOG.md` | Alle 12 Karten im 4-Felder-Format + Platzierungsregeln |

## Quickstart

```bash
npm install            # three + playwright (nur fürs Verify)
npm run dev            # http://localhost:4173/?view=set1 | ?view=set2 | ?view=prinzip
npx playwright install chromium   # einmalig
npm run verify         # 2× DPR Render aller Views → tmp/verify/*.png
```

Kein Bundler: `three` wird direkt aus `./node_modules/three/build/three.module.js` geladen, `npm install` ist also Pflicht. `npm run dev` ist ein Zero-Dependency-Node-Server (`scripts/dev-server.mjs`).

## 1-Zeilen-Embed

```html
<div data-helper="paket" data-size="96" data-state="idle"></div>
<script type="module">
  import { mountAllAnchors } from "./mount-helper.js";
  mountAllAnchors();
</script>
```

IDs: `stift`, `megafon`, `notizbuch`, `rechner`, `todo-liste`, `terminal`, `lupe`, `briefumschlag`, `paket`, `vorhaengeschloss`, `wecker`, `ordner`.

## Einen Agenten damit arbeiten lassen

1. Agent im Repo starten. Cursor liest `.cursor/rules/papercraft-helpers.mdc` automatisch, andere Agenten lesen `AGENTS.md`.
2. Für Grok Bot / Claude Code: `SKILL.md` als Skill einhängen.
3. Einen Befehl aus `PROMPTS.md` kopieren, z. B. *„Erstelle 6 neue 3D-Papercraft-Objekte für Thema Finanzen“*.
4. Der Agent ist erst fertig, wenn `npm run verify` grün ist und er die Screenshots angeschaut hat.

Regeln und Design-Tokens: [`AGENTS.md`](AGENTS.md) · [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) · [`SKILL.md`](SKILL.md) · [`PROMPTS.md`](PROMPTS.md)

## Lizenz & Attribution

MIT (siehe `LICENSE`). Papercraft- und SDF-Augen-Techniken sind inspiriert von [`n8n-io/nod`](https://github.com/n8n-io/nod) (Apache-2.0); es wurde kein Code daraus kopiert. Gebaut mit [Three.js](https://threejs.org) (MIT).
