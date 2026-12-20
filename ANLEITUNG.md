# Anleitung

Von diesem Ordner zur fertigen Website unter luca-ganz.com. Du brauchst nichts zu programmieren. Alles ist kostenlos.

## Was wo liegt

| Ordner / Datei | Was es ist |
|---|---|
| `content/` | Deine Einträge. Eine Textdatei pro Arbeit, Notiz oder Text. |
| `content/about.md` | Bio und Lebenslauf (Fenster „about“). |
| `media/` | Bilder und Videos. Platzhalter-Schleifen und Schriften liegen in Unterordnern. |
| `site.yml` | Name, Adresse, E-Mail und Telefon für die Visitenkarte. |
| `vorlage/app.html` | Die Gestaltung (Eingriff II). Nur anfassen, wenn du die Form ändern willst. |
| `build.mjs` | Baut aus allem die Website in den Ordner `public/`. |
| `.pages.yml` | Einstellungen für die Bearbeitungsoberfläche Pages CMS. |
| `wrangler.jsonc` | Einstellungen für Cloudflare. |
| `privat/` | Legst du dir selbst neben `content/` an, nur auf deinem Rechner. Steht in `.gitignore` und wird nie hochgeladen. |

## Einmalig einrichten (etwa 30 Minuten)

### 1. GitHub

1. Konto auf github.com anlegen.
2. Oben rechts **+** → **New repository**. Name: `lucaganz-site`. **Private** wählen. Erstellen.
3. Auf der leeren Seite: **uploading an existing file**. Den *Inhalt* dieses Ordners hineinziehen (nicht den Ordner selbst). Unten **Commit changes**.

   Wichtig: Einen Ordner `privat/` nie mit hineinziehen. Beim Hochladen über die Website beachtet GitHub die `.gitignore` nicht.

   Dateien, die mit einem Punkt beginnen (`.pages.yml`, `.gitignore`, `.github`), zeigt dein Rechner oft nicht an. Am Mac im Finder **Cmd + Shift + .** drücken, dann erscheinen sie. Prüfe danach auf GitHub, dass `.pages.yml` und `.gitignore` angekommen sind.

### 2. Cloudflare (die Website ins Netz stellen)

1. Konto auf cloudflare.com anlegen.
2. **Workers & Pages** → **Create** → **Import a repository** → GitHub verbinden → `lucaganz-site` wählen.
3. Einstellungen:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
4. **Deploy**. Nach ein bis zwei Minuten steht die Seite unter einer Adresse wie `lucaganz-site.<name>.workers.dev`. Dort zuerst alles ansehen.

Ab jetzt baut Cloudflare bei jeder Änderung im Repository neu. Du musst nichts mehr anstoßen.

### 3. Pages CMS (Inhalte bequem bearbeiten)

1. app.pagescms.org öffnen → **Sign in with GitHub**.
2. Zugriff auf das Repository `lucaganz-site` erlauben.
3. Links erscheinen **Einträge**, **Einstellungen** und **Media**.

Funktioniert auch am Handy im Browser.

### 4. Domain luca-ganz.com umziehen

Erst wenn die Seite unter der workers.dev-Adresse fertig aussieht:

1. Bei Format unter Domain-Einstellungen den **EPP-/Auth-Code** anfordern.
2. Bei INWX (oder Cloudflare Registrar) **Transfer** von luca-ganz.com starten, Code eingeben.
3. Danach in Cloudflare: Worker `lucaganz-site` → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `luca-ganz.com`, und noch einmal mit `www.luca-ganz.com`.
4. Erst wenn die Seite unter luca-ganz.com läuft: Format-Abo kündigen.

## Im Alltag

### Neue Arbeit anlegen

Pages CMS → **Einträge** → **Add an entry**.

- **Sichtbarkeit** steht am Anfang auf **privat**. Erst wenn du auf **öffentlich** stellst, erscheint der Eintrag auf der Website.
- **Art: Arbeit** wird eine Kachel mit Bild. **Notiz** wird eine Kachel ohne Bild, die als Text aufgeht. **Text** steht nur in der Liste „Texte“.
- **Schwerpunkt** an: Die Kachel wird groß.
- **Datum** bestimmt die Reihenfolge auf der Wand. **Jahr** ist das, was dasteht.
- **Bezüge**: andere Einträge auswählen. Die Verbindung zählt in beide Richtungen.
- **Publikation**: nur bei Texten ausfüllen, dann erscheinen sie im about unter „Publikationen“.

Speichern. Nach etwa einer Minute ist es online.

### Im Text auf einen anderen Eintrag verweisen

`[[lazerhaze]]` zeigt den Titel als Link. `[[lazerhaze|als Lazerhaze]]` zeigt deinen eigenen Text. Der Name ist der Dateiname ohne `.md`. Verweist du auf etwas Privates, bleibt nur der Text stehen, ohne Link.

### Bilder

- Im Eintrag unter **Bild** hochladen, darunter kurz beschreiben, was zu sehen ist.
- Oder eine Datei mit dem Namen des Eintrags in `media/` legen: `media/lazerhaze.jpg`.
- Bewegtbild: zusätzlich `media/lazerhaze.mp4` mit gleichem Namen. Dann läuft die Schleife, das JPG ist das Standbild für langsame Verbindungen.
- Ohne Bild bekommt die Arbeit eine Platzhalter-Schleife. Abschalten unter **Einstellungen** → „Platzhalter-Schleifen zeigen“.

### Bio und Lebenslauf

Eintrag **Über & Kontakt** (`about.md`). Die Absätze oben sind die Bio. Jede Überschrift wird ein Abschnitt. Zeilen im Format `2024 · Titel (Ort)` werden zur Tabelle mit Jahresspalte. Publikationen und Forschung hängt die Seite selbst an.

### E-Mail und Telefon

Pages CMS → **Einstellungen** → Kontakt. Erscheint nur auf der Visitenkarte.

## Was privat bleibt

Die Website enthält nur Einträge mit Sichtbarkeit **öffentlich**. Alles andere wird nicht versteckt, sondern gar nicht erst gebaut: Es steht in keiner Datei, in keinem Suchindex, unter keiner Adresse. Vor jeder Veröffentlichung prüft der Build alle erzeugten Dateien. Taucht dort ein Titel oder Name eines nicht-öffentlichen Eintrags auf, bricht er ab und es geht nichts online.

Trotzdem gilt: Das Repository liegt bei GitHub. Es ist privat, aber nicht verschlüsselt. Was GitHub niemals sehen soll, kommt in den Ordner `privat/` auf deinem Rechner, nicht in `content/`.

## Lokal ansehen (optional)

Mit Node.js (nodejs.org) im Terminal in diesem Ordner:

```
npm install
npm run vorschau
```

Dann im Browser die angezeigte Adresse öffnen.

## Ohne JavaScript

Unter `/arbeiten/` und `/texte/` liegt jede Arbeit noch einmal als einfache Seite. So bleibt alles lesbar ohne Skript, für Screenreader und für Suchmaschinen.

## Eigener Server statt Cloudflare

Die Datei `.github/workflows/sftp.yml.example` baut die Seite bei GitHub und lädt `public/` per SFTP hoch. In der Datei steht, wie man sie einschaltet.
