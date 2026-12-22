# DM-Deck · Prinzip & Katalog der 12 Aufgaben-Helfer

## Leitsatz: „Aufgabe statt Berufsbezeichnung“

Kein „Marketing Manager Bot“ und kein „Senior Dev Bot“, sondern ein kleines, greifbares Werkzeug für genau **eine wiederkehrende Aufgabe** mit klarer Grenze und sichtbarem menschlichem Freigabepunkt.

### Die 4-Felder-Karte pro Helfer

1. **Objekt + 1 Verb** — ein sofort erkennbares Arbeits-Objekt (z. B. *Paket · Ausliefern* statt *Release Manager*).
2. **Auslöser** — das feste Ereignis oder der Takt, bei dem der Helfer startet.
3. **Ergebnis** — der konkrete, prüfbare Output (Entwurf, Prüfliste, Release-Stand, Kurzbericht).
4. **Grenze** — wo der Helfer verbindlich stoppt (nie ungefragt senden, posten, zahlen oder live deployen).

---

## Alle 12 platzierbaren 3D-Papercraft-Objekte

### Set 1 · Helfer 1–6 (`?view=set1`)

| ID | Objekt | Verb | Auslöser | Ergebnis | Grenze |
| --- | --- | --- | --- | --- | --- |
| `stift` | **Stift** | Schreiben | Rohe Stichpunkte, Brief oder offene Nachricht | Fertiger Text-Entwurf im passenden Ton & Stil | Erfindet keine Fakten und sendet nie ungefragt ab. |
| `megafon` | **Megafon** | Berichten | Freigegebener Stand, Meilenstein oder Wochen-Ende | Kompaktes Update oder fertiger Post im Zielkanal | Veröffentlicht erst nach Freigabe – behebt nichts selbst. |
| `notizbuch` | **Notizbuch** | Festhalten | Abgeschlossenes Gespräch, Termin oder Beschluss | Sauberes Protokoll mit Datum, Grund und nächsten Schritten | Schreibt keine Kunden-Texte – bewahrt Fakten sauber auf. |
| `rechner` | **Rechner** | Prüfen | Neuer Build, PR, Budget-Entwurf oder Datenstand | Klares Prüfergebnis mit offenen Punkten und Abweichungen | Repariert nichts selbst – meldet klar, was stimmt und was abweicht. |
| `todo-liste` | **To-Do-Liste** | Planen | Neues Vorhaben, offene Rückmeldung oder Wochenstart | Priorisierte Schrittfolge mit klaren Fristen & Abhängigkeiten | Erledigt die Aufgaben nicht selbst – sorgt für ruhigen Takt. |
| `terminal` | **Terminal** | Bauen | Klar zugeschnittenes Issue oder reproduzierter Fehler | Lauffähiger Code-Stand oder geprüfter Pull Request | Ändert keine Projektziele und deployt nicht ungeprüft live. |

### Set 2 · Helfer 7–12 (`?view=set2`)

| ID | Objekt | Verb | Auslöser | Ergebnis | Grenze |
| --- | --- | --- | --- | --- | --- |
| `lupe` | **Lupe** | Suchen | Täglich morgens oder bei neuem Thema | Kurze Liste mit den 3–5 wichtigsten Treffern | Fasst zusammen, entscheidet und postet nicht selbst. |
| `briefumschlag` | **Briefumschlag** | Vorsortieren | Neue Mail, Slack-Nachricht oder Anfrage | Bündelt Nachrichten & legt fertigen Antwort-Entwurf bereit | Sendet niemals ungefragt ab. |
| `paket` | **Paket** | Ausliefern | Gemergter, geprüfter PR / Build | Sauberer Release über genau einen festen Pfad + Live-Check | Kein Deploy ohne grüne Checks und Freigabe. |
| `vorhaengeschloss` | **Vorhängeschloss** | Absichern | Vor jedem Versand, Deploy, Kauf oder Rechte-Zugriff | Klare Freigabe-Prüfung & geschützte Zugänge | Lässt nichts Kritisches ohne menschliches OK durch. |
| `wecker` | **Wecker** | Takten | Fester Zeitplan (z. B. alle 3–4 Stunden oder wöchentlich) | Kurze Meldung nur bei Abweichung | Bleibt still, solange alles grün ist. |
| `ordner` | **Ordner** | Ablegen | Neues Dokument, Slide-Deck, Beleg oder Beschluss | Sauber einsortiert und sofort wiederfindbar | Ändert keine Inhalte, legt nur strukturiert ab. |

---

## 3 Praxis-Ketten (`?view=prinzip`)

1. **Statt „Social Media Manager“:**
   **Lupe** *(Suchen)* → **Stift** *(Schreiben)* → **Mensch** *(Freigabe)* → **Megafon** *(Berichten)*
2. **Statt „DevOps Allrounder“:**
   **Terminal** *(Bauen)* → **Rechner** *(Prüfen)* → **Paket** *(Ausliefern)* → **Wecker** *(Takten)*
3. **Statt „Backoffice Assistent“:**
   **Briefumschlag** *(Vorsortieren)* → **Ordner** *(Ablegen)* → **Vorhängeschloss** *(Absichern)* → **Mensch** *(Freigabe)*

---

## Platzierungs-Regeln für Slides & Web

- **Auf Slides:** Maximal **3–4 Objekte** als klare horizontale Kette pro Folie, immer mit sichtbarem **Freigabepunkt für den Menschen** bei extern sichtbaren oder kritischen Schritten.
- **Im Web:** Genau **ein Objekt** als visueller Anker direkt neben der passenden Aufgaben-Karte oder Regel — nie als bloße Deko ohne eigene Aufgabe.
- **Performance & Barrierefreiheit:** Alle Anker teilen sich genau einen WebGL2-Renderer, pausieren offscreen automatisch per `IntersectionObserver` und liefern bei `prefers-reduced-motion: reduce` ein statisches Frame.

### 1-Zeilen-Einbettung per DOM-Anker

```html
<div data-helper="paket" data-size="96" data-state="idle"></div>

<script type="module">
  import { mountAllAnchors } from "./mount-helper.js";
  mountAllAnchors(document);
</script>
```

Verfügbare Attribute: `data-helper` (eine der 12 IDs), `data-size` (CSS-Pixel, Standard `96`), `data-state` (`idle`, `thinking`, `working`, `done`). Eigene Blender-`.glb`-Modelle lassen sich pro Objekt über `assetUrl` in `helpers.config.js` einhängen.
