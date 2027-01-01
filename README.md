# All Sorted

Five calm sorting games in one installable web app, for Android and iPhone. No build step, no libraries, no ads, no tracking. Plays offline after the first visit.

| Game | What you do |
| --- | --- |
| **Gem Swap** | A big animal picture made of gems, all mixed up. Tap patches to lift them: they ride a 64-place loop and drop into the gaps that need their colour (16 cute animals) |
| **Tidy Rooms** | Tap things to tidy them: two categories are open at a time, and a tray holds 3 things that have to wait. The room is bigger than the screen: drag to look around (6 rooms) |
| **Bottles** | Pour until each bottle holds one colour |
| **Shelf Match** | Put three of a kind on one shelf to clear them |
| **Colour Blend** | Swap tiles until the colours flow smoothly |

Levels never run out. Gem Swap pictures and Tidy Rooms repeat in new arrangements once you have seen them all. Gem Swap pictures grow from 22 by 22 gems at level 1 to 42 by 42 at level 17, and every gem starts in the wrong place. Tidy Rooms floors grow from 7 categories and 42 things up to 88 things, with 5 to 8 in each category (fewer on small screens), and every one can be finished.

## Put it online with GitHub Pages

1. Create a new **public** repository on GitHub.
2. On the repository page choose **Add file > Upload files**, then drag in everything from this folder. `index.html` must be at the top level, not inside another folder.
3. Press **Commit changes**.
4. Open **Settings > Pages**. Under *Build and deployment* choose **Deploy from a branch**, then branch **main**, folder **/ (root)**, and **Save**.
5. After a minute or two the app is at `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

All paths are relative, so any repository name works.

## Install it on a phone

- **Android (Chrome):** open the address, then tap **Install** on the menu screen, or use the browser menu > **Add to Home screen**.
- **iPhone (Safari):** open the address, tap **Share**, then **Add to Home Screen**.

Progress is saved on each device and is not shared between devices.

## Admin mode

For checking levels. On this computer (`localhost`) the menu has an **Admin mode** button. The published app does not show the button; there, open it in either of these ways:

- add `#/admin` to the end of the address, or
- in the app, open Settings and tap the word **Settings** five times.

It lists the first 60 levels of each game with a thumbnail and an automatic check, and marks the ones you have opened. Any other level number can be opened too. While playing there, **Previous**, **Finish level** and **Next** move through the levels. Nothing you do there changes the player's progress.

There is no password: the app is a public web page, so anyone who knows the address can open admin mode. It only shows levels; there is nothing private in it.

## Try it on this computer

Opening `index.html` by double-clicking does not work, because browsers block JavaScript modules on local files. Start a small server in this folder instead:

```powershell
python -m http.server 8123 --bind 127.0.0.1
```

Then open http://localhost:8123.

## Change things

| To change | Edit |
| --- | --- |
| App name | `index.html`, `manifest.webmanifest`, and `wordmark()`, titles in `js/app.js` |
| Gem pictures | `DRAWINGS` in `js/games/pictures.js`: coloured shapes on a 100 by 100 sheet |
| Look of the gems | `cutSquare()` (in place) and `cutRound()` (misplaced, and on the loop) in `js/games/gems.js`, colours in `GEMS` in `pictures.js` |
| Rooms and categories | `ROOMS` in `js/games/rooms.js` |
| Room backgrounds | `SCENES` in `js/games/scenes.js`, one for each room name |
| Tidy Rooms rules | `OPEN` (categories at a time), `SPARE` (spare spaces; also draw the place in `trayArt`) and `stock()` and `MOST` (number of things), `roomSize()` (how much bigger than the screen the room is), `ZOOM` (size of the things) in `js/games/tidy.js` |
| Object drawings | `DRAW` in `js/things.js`, their tints in `js/art.js` |
| Difficulty | `sizeFor()`, `mixUp()` and `HANDFUL` in `gems.js`, `deal()` in `bottles.js`, `stock()` in `shelves.js`, `SIZES` in `blend.js` |

If you add a new file, also add it to `FILES` in `sw.js` so it is available offline. Changes you upload show up the next time the app is opened online.
