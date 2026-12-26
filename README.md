# Ulti

Rablóulti telefonra, egy játékosnak, két gépi ellenféllel. Egyetlen weboldal, kiszolgáló nem kell hozzá: nyisd meg az `index.html` fájlt egy böngészőben (a `lapok/` mappa maradjon mellette). Az állást a böngésző jegyzi meg.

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
| `index.html` | A kész játék, a `src/` fájljaiból készül |

Az `index.html` helyett a `src/` fájljait módosítsd, utána:

```sh
npm run build   # index.html újraépítése
npm test        # szabályok és elszámolás ellenőrzése
npm run sim     # gépek egymás elleni próbajátéka
```

A `tools/ui.js` böngészőben játszik végig néhány leosztást, ehhez a Playwright csomag kell.

## A kártyaképek eredete

A képek a [tomasdrus/hungarian-playing-cards](https://github.com/tomasdrus/hungarian-playing-cards) tárból valók, ahol nincs feltüntetve felhasználási engedély. Nyilvánossá tétel vagy terjesztés előtt ezt tisztázni kell.
