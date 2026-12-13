# Murmel Boss – TikTok LIVE

Dieser kleine Server liest Kommentare, Geschenke und Likes aus deinem TikTok LIVE und schickt sie ins Spiel. Er liefert das Spiel auch selbst aus. Er liest nur und postet nichts.

## Einrichtung nur mit dem Handy (einmalig, ca. 15 Minuten)

1. **GitHub:** Auf github.com ein Konto anlegen und ein neues Repository erstellen, z. B. `murmel-boss`. Dann „Add file → Upload files" wählen und diese 4 Dateien hochladen: `index.html`, `server.js`, `package.json`, `README.md`. Mit „Commit changes" bestätigen.
2. **Render:** Auf render.com mit dem GitHub-Konto anmelden. „New → Web Service" wählen und das Repository auswählen.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
   - Unter „Environment" eine Variable anlegen: `TIKTOK_USERNAME` = dein TikTok-Name ohne @
3. „Deploy" drücken. Nach 1–3 Minuten bekommst du eine Adresse wie `https://murmel-boss.onrender.com`.

## Streamen

1. Die Render-Adresse im Handy-Browser öffnen und zum Home-Bildschirm hinzufügen. Dann läuft das Spiel im Vollbild.
2. Unten links steht der Status: **„Waiting for LIVE"** heißt, dass der Server wartet, bis dein LIVE läuft.
3. In TikTok ein LIVE mit **Bildschirm teilen** (Games / Screen Share) starten und zurück zum Spiel wechseln.
4. Nach spätestens etwa einer Minute steht unten **„● LIVE @name"**. Die Test-Murmeln verschwinden, ab jetzt spielen deine Zuschauer.

Anderen TikTok-Namen testen: `https://deine-adresse.onrender.com/?u=anderername`

## Gut zu wissen

- Die kostenlose Render-Stufe schläft nach 15 Minuten ohne Besucher. Das erste Öffnen dauert dann ca. 1 Minute.
- Bildschirm teilen in TikTok braucht freigeschaltetes LIVE (laut TikTok-Ratgebern 1.000 Follower, ab 18).
- Die Verbindung nutzt die inoffizielle Bibliothek `tiktok-live-connector`. Wenn TikTok etwas ändert, kann sie zeitweise ausfallen. Dann hilft meist ein Update (in Render „Manual Deploy" drücken).
- Mit PC und TikFinity geht es auch ohne Server: `index.html` öffnen mit `?tikfinity` am Ende der Adresse.
