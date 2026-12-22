# DESIGN-SYSTEM.md

## Theme (`THEME` in helpers.config.js)
Der Hintergrund ist `#fbfbfe`, Karten sind `#ffffff` mit Hairline `#e8e8f0`. Text ist `#2c2d38`, soft `#5a5c6c`, muted `#828496`. Der Akzent ist Indigo `#49439b`, Lavender `#eae8f7`. Die Karten haben einen großen Radius (~18–20 px), einen weichen Schatten und pro Helfer einen radialen `halo` hinter dem Objekt.

## Papier-Rampen
Jede Rampe hat vier Stops: `[deepShadow, midShadow, body, sunlitHighlight]`. Der Shader mappt Lambert-Licht auf diese Stops, also Toon-artig, aber weich, und legt Papierkorn und Falz-Abdunklung an den Kanten darüber. Neue Rampen folgen demselben Muster: gleicher Farbton, Helligkeit steigt gleichmäßig, die Sättigung fällt zum Highlight hin leicht ab.

Vorhandene Rampen: ceramic, cream, wood, coral, slate, screenDark, violet, lilac, navy, cyan, mint, mintLight, amber, glowMint, glowCyan, kraft, sky, glass, silver.

## Augen
| Untergrund | Modus |
|---|---|
| helles Papier | `ink` (#1b1736) |
| dunkles Indigo/Violett | `ivory` |
| dunkler Screen | `glow` (Mint-Weiß, leicht leuchtend) |

Startwerte: `width 0.7–0.92`, `height 0.34–0.48`, `radius ≈ 0.2–0.25`, `spacing ≈ 0.5–0.56`, `tall ≈ 1.24`.

## Kamera & Bühne
`fov 28`, Kamera `[0, 0.32, 6.2]` → Ziel `[0, -0.02, 0]`. Das Objekt bleibt in etwa ±1.2 Einheiten. Im Grid haben die Anker 204 px, in Ketten 64 px, im Web 96 px.

## Typografie & UI
Es gibt Pills mit `pillBg`/`pillText` für das Verb. Titel sind kurz und im Aussagesatz („Aufgabe statt Berufsbezeichnung.“). Der Text ist deutsch, ohne Marketing-Floskeln.

## Bewegung
`idle` atmet ruhig. `thinking` neigt sich und schaut zur Seite, `working` lässt das Teil rhythmisch arbeiten, `done` macht einen Hüpfer. `poke` ist ein Federstoß beim Klick, dazu kommt der Look-at zum Cursor. Alles ist gedämpft, nichts ruckt.
