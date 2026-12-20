# Tintwork

Tintwork is a color-by-number game that runs in the browser. It is a static site with plain ES modules, so there is nothing to build or install.

## Running it

Serve the folder with any static file server and open it:

```
python3 -m http.server 8000
```

Browsers refuse to load ES modules from `file://`, so opening `index.html` directly does not work.

## Installing as a web app

When the site is served over HTTPS, browsers offer to install it: "Add to Home Screen" in Safari's share menu on iPad and iPhone, or the install button in Chrome and Edge. `sw.js` caches the game files on the first visit, so the game opens and plays offline after that.

Every push to `main` publishes the web files to GitHub Pages through `.github/workflows/pages.yml`. The site lives at https://javipus.github.io/coloring/ once Pages is enabled with GitHub Actions as its source.

`sw.js` lists the files it downloads at install. Add new files to that list, including new pictures.

## iPad and iPhone app

`ios/Tintwork.xcodeproj` wraps the same game in a Swift app. `GameWebView.swift` puts a `WKWebView` on screen and serves `index.html`, `css/` and `js/` from the app bundle on an `app://` scheme, so the app works offline and keeps progress between launches. When the page runs inside the app, it asks Swift for haptic taps and for the system share sheet when you save a finished picture.

To run it:

1. Open `ios/Tintwork.xcodeproj` in Xcode 15 or later.
2. Select the Tintwork target, open Signing & Capabilities, and choose your team. Change the bundle identifier from `com.example.tintwork` to one of your own.
3. Pick an iPad simulator or a connected iPad and press Run.

The project file comes from `ios/generate_project.rb`. Run the script again after you add Swift files or new top-level web files.

## Playing

The gallery lists the pictures. When you open a picture, the game selects the first color that still has empty cells and shades those cells gray.

- Tap a cell to fill it with the selected color. If the tap misses a small cell by a few pixels, the game fills the nearest matching cell within a fingertip.
- Drag to pan. Pinch or scroll to zoom. Numbers in small cells appear as you zoom in.
- Long-press an empty cell to switch to its color.
- The bulb button glides to an empty cell of the selected color.
- When the last cell is filled, you can replay the picture as a time-lapse or save it as a PNG.

The game saves progress in `localStorage` after every fill.

## How pictures are made

Each file in `js/pictures/` builds a picture by adding shapes in paint order with the helpers from `js/geom.js`. A shape is an SVG path plus a palette color. Shapes may overlap freely, because later shapes cover earlier ones, as in a paper collage.

When you open a picture, `js/analyze.js` paints it into a small offscreen canvas, giving every shape its own flat color. From those pixels it finds the visible pieces of each shape and puts a number at the roomiest point of every piece. Tapping any piece fills the whole shape.

To add a picture:

1. Write a `build()` function that returns `B.done()` from a `builder(palette)`.
2. Register it in `js/pictures/index.js`.

Saved progress stores shape indices, so reordering the shapes of a published picture scrambles the saves of people who already started it.

## Layout

```
index.html            page shell
sw.js                 service worker for offline play
manifest.webmanifest  install metadata
css/style.css         styles
js/app.js             routing and gallery
js/game.js            coloring screen: view, input, palette, replay, export
js/render.js          painting the page and the numbers
js/analyze.js         visible pieces, label positions, hint targets
js/store.js           progress in localStorage
js/geom.js            path helpers for authoring
js/pictures/          the pictures
ios/                  Xcode project and Swift sources for the app
```
