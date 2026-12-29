# Ulti

Rablóulti telefonra, egy játékosnak, két gépi ellenféllel. Telepíthető webapp, internet nélkül is működik.

**Játék: https://senkisemsem.github.io/ulti/**

## Telepítés androidos telefonra

1. Nyisd meg a fenti címet Chrome-ban, internetkapcsolattal.
2. Koppints a játék tetején a Telepítés gombra, vagy a Chrome menüjében a „Hozzáadás a kezdőképernyőhöz” pontra.
3. Ezután a kezdőképernyőről indul, internet nélkül is.

Az állást a telefon jegyzi meg, másik eszközre nem kerül át. Az új változat magától letöltődik, amikor van internet, és a következő indításkor jelenik meg.

## Szabályváltozat

- A legkisebb bemondás a piros passz (2 pont). A sima passz a beállításokban bekapcsolható.
- Négy ász bemondható, a betli 5, a durchmars 6 pont.
- A saját licitre is rá lehet rabolni.
- Kontra az első ütés után, elemenként, Fedák Sáriig (×64).

A teljes szabály és a 42 fokú licitsor a játék Szabályok ablakában olvasható.

## Felépítés

| Fájl | Mi van benne |
|---|---|
| `src/engine.js` | Szabályok, elszámolás, gépi játékos |
| `src/page.html` | A felület és a működése |
| `src/style.css` | Megjelenés |
| `lapok/` | Kártyaképek |
| `betuk/`, `ikonok/` | Betűtípusok és alkalmazásikonok |
| `src/sw.js` | Az offline működés sablonja |
| `manifest.webmanifest` | A telepíthető alkalmazás adatai |
| `index.html`, `sw.js` | A kész játék, a `src/` fájljaiból készül |

Az `index.html` és a gyökérben lévő `sw.js` helyett a `src/` fájljait módosítsd, utána:

```sh
npm run build   # index.html újraépítése
npm test        # szabályok és elszámolás ellenőrzése
npm run sim     # gépek egymás elleni próbajátéka
```

A `tools/ui.js` böngészőben játszik végig néhány leosztást, a `tools/offline.js` pedig a telepíthetőséget és az offline indulást ellenőrzi. A `tools/nezetek.js` minden játékhelyzetet lefényképez telefon- és tabletméretekben, és jelzi, ha valami kilóg. Ezekhez a Playwright csomag kell.

## Felhasznált anyagok

A képek a [tomasdrus/hungarian-playing-cards](https://github.com/tomasdrus/hungarian-playing-cards) tárból valók, ahol nincs feltüntetve felhasználási engedély.

Betűtípusok: [Vollkorn](https://fonts.google.com/specimen/Vollkorn) és [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans), SIL Open Font License 1.1.
