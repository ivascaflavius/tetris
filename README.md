![Teracota: tiles shattering as four rows clear](art/cover.png)

# Teracota

A falling-tile game with eight modes, for phones, tablets and computers. *Teracotă* is Romanian for the glazed tiles of old stoves, and you play behind the fire door of one.

### [▶ Play it now](https://ivascaflavius.github.io/teracota/)

Nothing to download and no account. It runs in the browser, and you can install it from there to play offline.

## Ways to play

| Mode | |
|---|---|
| **Marathon** | Faster every ten lines. How long can you last? |
| **Sprint** | 40 lines, as fast as you can |
| **Blitz** | Two minutes for the best score |
| **Dig** | Break through ten rows of rubble |
| **Tide** | Rubble keeps rising. Clear lines to hold it back |
| **Cascade** | Tiles fall loose, sparks explode, and chains multiply |
| **Zen** | No rush and no game over |
| **Daily** | 75 pieces, the same for everyone that day |

- **Challenge a friend:** after a game, send a link. They get the same pieces and your result to beat.
- **28 achievements** unlock new tile styles: painted, raw clay, lustre and mended with gold.
- **Touch, mouse or keyboard.** On a phone, drag, tap and flick, or use the buttons on the screen.
- English and Romanian, light and dark. Every kind of piece has its own motif, so nothing depends on colour alone.

## Good to know

- Records and settings stay in your browser. Nothing is collected or sent.
- Clearing the site's data clears your records too.
- Challenge results aren't checked. It's a game between friends.

## Run it yourself

There's no build step. Serve the folder with any web server:

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Local copies skip the offline worker, so you always see your latest edit. Add `?sw` to the address to try it.

The tests need Node 22 or newer. The browser ones also need Playwright:

```bash
npm test

npm ci && npx playwright install chromium
npm run test:browser
npm run pictures      # redraws the cover and the icons
```

How it works, and why, is in the [specification](SPEC.md).

## Publishing

Every push to `main` runs the tests. If they pass and the repository is public, it's then published to GitHub Pages. This needs **Settings > Pages > Source** set to **GitHub Actions** once.

## Credits

An idea by [Flavius Ivașca](https://github.com/ivascaflavius), expanded and built using AI. The typefaces are Rubik and Yeseva One, both under the SIL Open Font License ([Rubik](fonts/OFL-Rubik.txt), [Yeseva One](fonts/OFL-Yeseva.txt)).

## License

[MIT](LICENSE). Use it, change it and share it.
