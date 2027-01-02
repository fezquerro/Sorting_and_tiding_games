# All Sorted

Four calm sorting games in one installable web app, for Android and iPhone. No build step, no libraries, no ads, no tracking. Plays offline after the first visit.

| Game | What you do |
| --- | --- |
| **Gem Swap** | A big animal picture made of gems, all mixed up. Tap patches to lift them: they ride a 64-place loop and drop into the gaps that need their colour (50 cute animals) |
| **Tidy Rooms** | Tap things to tidy them: two categories are open at a time, and a tray holds 3 things that have to wait. The room is bigger than the screen: drag to look around (15 rooms) |
| **Bottles** | Pour until each bottle holds one colour |
| **Colour Blend** | Swap tiles until the colours flow smoothly (6 easy levels) |

Levels never run out, except in Colour Blend. Gem Swap pictures and Tidy Rooms repeat in new arrangements once you have seen them all. Every Bottles level is a new deal of 12 colours in 5 layers. In these three games every level is equally hard, from the first one on. Gem Swap pictures have 42 by 42 gems, and every gem starts in the wrong place. Tidy Rooms floors have up to 240 things in 30 categories, in three layers (fewer on small screens). A box asks for 3 to 6 things, and a category with more things comes back later in the level. Every level can be finished.

All three have a tutorial of three short lessons. It is offered the first time you open the game and can be skipped at any moment. Later it is under **How to play** in the list of levels (tap the level number).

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
| Tidy Rooms rules | `OPEN` (categories at a time), `SPARE` (spare spaces; also draw the place in `trayArt`) and `stock()` and `MOST` (number of things), `EACH` (things in a category, on average), `ASK` (things in a box), `TIMES` (how often a category comes up), `LAYERS` (how high they are piled), `RISK` (how easily you get stuck), `roomSize()` (how much bigger than the screen the room is), `ZOOM` (size of the things) in `js/games/tidy.js` |
| Object drawings | `DRAW` in `js/things.js`, their tints in `js/art.js` |
| Tutorials | `LESSONS` in `gems.js`, `tidy.js` and `bottles.js` |
| Difficulty | `SIZE`, `PATCH` and `HANDFUL` in `gems.js`, `SIZE` (layers) and `LUCK` in `bottles.js`, `SIZES` in `blend.js` |

If you add a new file, also add it to `FILES` in `sw.js` so it is available offline. Changes you upload show up the next time the app is opened online.
