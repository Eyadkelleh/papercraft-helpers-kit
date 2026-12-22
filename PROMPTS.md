# PROMPTS.md — Befehle zum Kopieren

Jeder Befehl setzt voraus, dass der Agent im Repo läuft und `AGENTS.md` befolgt.

## Deutsch

**Neues Set**
> Erstelle 6 neue 3D-Papercraft-Objekte für das Thema **[Thema]**. Jedes Objekt bekommt 1 Verb, Auslöser, Ergebnis und Grenze und überschneidet sich nicht mit den bestehenden 12. Füge sie als `set: 3` mit eigenem View `?view=set3` hinzu, nimm den View in `scripts/verify.mjs` auf, führe `npm run verify` aus und zeig mir die Screenshots.

**Einzelnes Objekt**
> Baue das Objekt **[Objekt]** für die Aufgabe **[Verb]** nach dem 5-Schritte-Rezept in AGENTS.md. Auslöser: [...], Ergebnis: [...], Grenze: [...]. Danach verifizieren und Screenshot zeigen.

**Prinzip-Folie**
> Baue eine 16:9-Prinzip-Folie „Aufgabe statt Berufsbezeichnung“ mit der Praxis-Kette **[Statt „Jobtitel“: Objekt A → Objekt B → Mensch · Freigabe → Objekt C]**. Halte dich an maximal 4 Steps und das Layout von `?view=prinzip`, verifiziere bei 2× DPR und gib mir den Screenshot.

**Web-Anker**
> Hänge das Objekt **[id]** als `data-helper`-Anker (96 px) neben die Karte **[Karte]** in meiner Landingpage **[Pfad]**. Nutze `mountAllAnchors()` und behalte die Offscreen-Pause und Reduced-Motion bei. Verifiziere die Seite bei 2× DPR.

**Feinschliff**
> Prüfe Objekt **[id]** bei 2× DPR auf Clipping, Z-Fighting und Augenkontrast und korrigiere nur dieses Objekt.

## English

**New set**
> Create 6 new 3D papercraft objects for **[topic]**. Give each object one verb, a trigger, a result, and a boundary, with no overlap with the existing 12. Add them as set 3 with `?view=set3`, add that view to verify.mjs, run `npm run verify`, and show me the screenshots.

**Principle slide**
> Build a 16:9 "task instead of job title" slide with the chain **[A → B → Human approval → C]**. Use at most 4 steps, follow the `?view=prinzip` layout, and verify at 2× DPR.

**Web anchor**
> Embed helper **[id]** as a 96px `data-helper` anchor next to **[card]** in **[page]**, then verify at 2× DPR.
