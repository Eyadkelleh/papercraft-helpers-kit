# AGENTS.md — papercraft-helpers-kit

Master-Anleitung für jeden Agenten (Cursor, Claude Code, Codex, Grok Bot). Lies sie komplett, bevor du etwas änderst.

## Ziel
Greifbare 3D-Papercraft-Objekte im Stil von nod.n8n.io bauen. Jedes Objekt steht für **eine** wiederkehrende Aufgabe. Das Prinzip heißt **„Aufgabe statt Berufsbezeichnung“**.

## Architektur

| Datei | Rolle | Anfassen? |
|---|---|---|
| `paper-shader.js` | `preparePaperGeometry(geom, seed)` (Flat-Shading + Falz-Attribute), `createPaperMaterial(ramp4, opts)`, `createContactShadowMesh(r)`, `getPaperGrainTexture()` | Nur für Engine-Änderungen |
| `nod-eyes.js` | `createNodEyes({ mode, pos, width, height, radius, spacing, tall })` → `{ group, ... }` | Nicht umbauen, nur aufrufen |
| `spring-rig.js` | `HelperRig`, `STATES` – gedämpfte Federn für Pose, Blinzeln, Look-at | Selten |
| `helpers.config.js` | `THEME`, `PAPER_RAMPS`, `DEFAULTS`, `makePart()`, `buildXxx()`-Builder, `HELPERS[]`, `PRINCIPLE_CHAINS[]` | **Hier kommen neue Objekte rein** |
| `mount-helper.js` | `mountHelper(el, id, opts)`, `mountAllAnchors(root, opts)`, geteilter WebGL2-Renderer, IntersectionObserver, Reduced-Motion, `.glb` via `assetUrl` | Selten |
| `index.html` | Demo-Views `set1`, `set2`, `prinzip` | Neue Views/Folien hier |
| `scripts/verify.mjs` | 2× DPR Headless-Chromium-Check | Neue Views in die Liste aufnehmen |

Alle Module importieren Three über `./node_modules/three/build/three.module.js`. Keine Bundler, keine CDN-URLs.

## Harte Regeln (nicht verhandelbar)

1. **Nur greifbare Alltagsobjekte.** Null menschliche Körper, null Jobtitel im sichtbaren UI. `internalRole` bleibt intern in der Config und wird nie gerendert. Jobtitel tauchen nur durchgestrichen als „Statt Jobtitel“ auf der Prinzip-Folie auf.
2. **Papier, kein Plastik.** Jedes Mesh über `makePart()`, also `preparePaperGeometry` + `createPaperMaterial(PAPER_RAMPS[key])`. Nutze 4-Stop-Rampen `[deepShadow, midShadow, body, highlight]`. Nie `MeshStandardMaterial` oder `MeshPhongMaterial`, kein Specular und kein Glanz. Nimm Low-Poly-Segmente (6–14), damit die Facetten wie gefaltet wirken. Ein Kontaktschatten kommt automatisch aus `mount-helper.js`.
3. **Augen nur über `nod-eyes.js`.** Zwei SDF-Vertikal-Ovale mit `fwidth()`-Antialiasing, wanderndem Catchlight und weichem Papierschatten. Die Modi:
   - `ink` auf hellem Papier (ceramic, cream, kraft, glass, mint ...)
   - `ivory` auf dunklem Indigo/Violett
   - `glow` auf dunklen Screens (`screenDark`)
   Keine Kulleraugen mit Outline, keine Sticker, keine Münder, keine Arme oder Beine. Die Augen sitzen leicht vor der Fläche (z ≈ Flächentiefe + 0.005–0.01), sonst gibt es Z-Fighting.
4. **Bewegung & Web-Safety.** Zustände `idle`, `thinking`, `working`, `done`, `poke` und Cursor-Look-at über `HelperRig`. Es gibt einen geteilten WebGL2-Renderer, auch bei vielen Ankern. Offscreen pausiert der `IntersectionObserver`. Bei `prefers-reduced-motion: reduce` wird statisch gerendert. Über `.glb` lässt sich ein Modell per `assetUrl` tauschen. Die eigene Animation des Objekts läuft nur in `animate(pose)`, mit `pose.t`, `pose.swing` und `pose.lift`.
5. **4-Felder-Struktur.** Jeder Helfer braucht `name` + `taskVerb` (Objekt + 1 Verb), `trigger` (Auslöser), `result` (Ergebnis) und `boundary` (Grenze: stoppt vor Senden, Posten, Zahlen oder Deploy ohne OK).
6. **Platzierung.** Eine Folie zeigt maximal 3–4 Objekte als Kette mit sichtbarem **Mensch · Freigabe**-Gate. Im Web steht genau ein Objekt als `data-helper`-Anker neben der passenden Karte oder Regel, nie als reine Deko.
7. **Visuelle Verifikation ist Pflicht.** Ohne `npm run verify` ist nichts fertig: 2× DPR, 1440×810, 0 Console- und Page-Errors, 0 px vertikaler Overflow. Danach die PNGs in `tmp/verify/` **ansehen** und prüfen: Clipping am Canvas-Rand, Z-Fighting, Augenkontrast, Text-Overflow, Silhouette bei 96 px erkennbar. Sag nie „sieht gut aus“, ohne das Bild gesehen zu haben.

## Rezept: neues Objekt in 5 Schritten

1. **Aufgabe festlegen.** Ein Objekt, ein Verb, Auslöser, Ergebnis, Grenze. Keine Überschneidung mit bestehenden 12 (`PRINZIP-KATALOG.md`).
2. **Builder schreiben** in `helpers.config.js`, nach dem Muster von `buildLupe()`:
   ```js
   // 13. Kalender (Terminieren · internalRole: Assistant)
   function buildKalender() {
     const root = new THREE.Group();
     const body = new THREE.Group();
     const emissives = [];
     const base = makePart(new THREE.BoxGeometry(1.3, 1.2, 0.18), "ceramic", { seed: 1301 });
     const header = makePart(new THREE.BoxGeometry(1.32, 0.3, 0.2), "coral", { pos: [0, 0.5, 0.01], seed: 1302 });
     const eyes = createNodEyes({ mode: "ink", pos: [0, 0.02, 0.1], width: 0.7, height: 0.34, radius: 0.2, spacing: 0.5, tall: 1.24 });
     body.add(base, header, eyes.group);
     root.add(body);
     return { root, eyes, emissives, animate(pose) { header.rotation.x = Math.sin(pose.t * 2) * 0.03 + pose.lift * 0.1; } };
   }
   ```
   Nutze Seeds im Bereich `<nr>01–<nr>99`. Bleib ungefähr in einer Bounding-Box von ±1.2, sonst clippt das Objekt.
3. **Eintrag in `HELPERS[]`** mit `id` (kebab, ohne Umlaute), `set`, `name`, `taskVerb`, `tagline`, `trigger`, `result`, `boundary`, `accent`, `halo`, `pillBg`, `pillText`, `internalRole`, `examples[3]`, `initialPose`, `assetUrl: null`, `buildConstruct`.
4. **Einhängen.** Ein neues Set bekommt einen View in `index.html` (Grid wie `set2`), und der View kommt in die `views`-Liste von `scripts/verify.mjs`. Für eine Kette erweiterst du `PRINCIPLE_CHAINS` mit `{ kind: "helper" | "human" }`-Steps.
5. **Verifizieren.** `npm run verify` ausführen, die Screenshots ansehen, Fehler fixen und wiederholen. Danach `PRINZIP-KATALOG.md` um die 4-Felder-Karte ergänzen.

## Neue Keynote-Folie (16:9)
Orientiere dich am View `prinzip` in `index.html`: 1440×810, Titel + Kicker-Pill, 4-Felder-Leiste, bis zu 3 Ketten-Zeilen mit ≤4 Steps. Darunter muss mindestens ein Mensch·Freigabe-Step sein. Mini-Objekte werden über `mountHelper(el, id, { size: 64 })` eingehängt.

## Verboten
- Menschliche Figuren, Avatare, Gesichter mit Mund, Hände
- Sichtbare Jobtitel als Label
- Glänzende PBR/Phong-Materialien, Neon-Gradients, Emoji-Deko
- Ein Renderer pro Objekt, Animationen ohne Offscreen-Pause
- „Fertig“ ohne gesehenen 2× DPR Screenshot
