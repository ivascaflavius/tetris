# Tetris

The falling-block classic with eight ways to play, from a calm Zen game to exploding Cascades.

### [▶ Open it](https://ivascaflavius.github.io/tetris/)

Nothing to download and no account. It runs in the browser, and you can install it from there to use offline.

## Run it yourself

There's no build step. Serve the folder with any web server:

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Local copies skip the offline worker, so you always see your latest edit. Add `?sw` to the address to try it.

The tests need Node 22 or newer:

```bash
npm test
```

## Publishing

Every push to `main` runs the tests and then publishes to GitHub Pages. This needs **Settings > Pages > Source** set to **GitHub Actions** once.

## Credits

An idea by [Flavius Ivașca](https://github.com/ivascaflavius), expanded and built using AI.

## License

[MIT](LICENSE). Use it, change it and share it.
