# Münzinventar

Inventory for a coin collection, in German. Photograph a coin, and Claude identifies it, looks up prices on the web and adds it to the inventory.

Demo with invented sample coins: https://notsosecret.github.io/muenzinventar/

![Münzinventar with sample data](screenshot.jpg)

- Scans run in the background, so the next coin can be photographed right away
- Recognises coins that are already in the inventory and counts them up
- Points out when the side with the year or mint mark is missing
- Shows every thumbnail upright; the angle comes from the scan and can be corrected by hand
- Front and back can be photographed in any order, also for up to 40 photos at once; the page pairs the sides and names them, and a tap corrects it
- Whole album pages: photograph the page, turn it over, photograph it again. The page mirrors the pockets, so every coin gets its own front and back. A second side can also be added to existing entries without changing the count
- Reads labels, certificates and packaging: photograph them with the coin or later, empty fields are filled in, and the page asks before replacing anything
- Shows a price range per coin, with the prices behind it
- Flags coins that could be a much more valuable variant, says which feature to check and links the source; the value only changes once the feature is confirmed
- Splits the total into metal value and collector value
- CSV export, and a ZIP export with all photos
- The GitHub Pages version imports that ZIP and keeps it only in the browser (IndexedDB), nothing is uploaded
- New coins can be photographed on the GitHub Pages version too. They stay in that browser until a small ZIP brings them to the Claude artifact, which identifies and values them

## Files

| File | Purpose |
|---|---|
| `index.html` | The app, a single file that runs as a Claude artifact |
| `demo.js` | Stand-in for the Claude connection: invented sample coins, or an imported collection from this browser |
| `build.mjs` | Builds the standalone demo into `demo/` |

## Run the demo

```
node build.mjs
```

Then serve `demo/` with any static server. Photo recognition and price search are switched off there, because they need Claude.

The `gh-pages` branch holds the built demo that GitHub Pages serves. To update it, build and copy the contents of `demo/` there.

## Run the app

Publish `index.html` as a Claude artifact with these capabilities:

```json
{
  "db": {"rules": [
    {"path": "coins", "read": "view", "write": "admin"},
    {"path": "scans", "read": "admin", "write": "admin"}
  ]},
  "assets": {},
  "sample": {"images": true, "webSearch": true},
  "downloads": true
}
```

Coins and photos are stored in the artifact, not in this repository.
