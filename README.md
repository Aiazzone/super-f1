# Super F1

A top-down pixel-art Formula racing game. It runs in the browser on PC (Windows, Linux,
Mac) and on phones, and can be installed as an app.

It is drawn by the graphics card with **WebGL 2 (OpenGL ES 3.0 in the browser)**, so it runs
smoothly on slow PCs and small boards too (e.g. NVIDIA Jetson). Browsers without WebGL 2 use
the normal 2D canvas.

**Play it now: https://aiazzone.github.io/super-f1/**

![Main menu](docs/screenshots/menu.png)

| | |
|---|---|
| ![Race start](docs/screenshots/start.png) | ![Hairpin with tyre walls](docs/screenshots/race.png) |
| ![Rain in the desert](docs/screenshots/rain.png) | ![Sunset](docs/screenshots/sunset.png) |
| ![Night race](docs/screenshots/night.png) | ![Fuel, tyres, damage and the call to the pits](docs/screenshots/pit-call.png) |

## Features

- 24 circuits in the order of the 2026 calendar, each with its country's flag: 20 follow the real
  layouts, 4 are original. Eleven teams, championship (4 or 24 Grands Prix), single race, time trial,
  qualifying.
- Weather that changes during the race (rain, showers that stop), sunset and night races.
- Optional fuel, tyre wear and car damage, with pit stops; DRS on the straights.
- Synthesised F1 engine sounds, a different one for each team, with gear shifts and the
  Doppler effect of the cars going by; dance music in the menus.
- Team radio with a speaking team principal, celebrations on the podium.
- A living circuit: marshals, photographers, car parks, ponds, flags and confetti on the grandstands,
  birds, seagulls and butterflies, the TV helicopter, an advertising blimp and aerobatic jets.
- Local network multiplayer for up to 11 drivers (free places go to the AI).
- Drawn on the GPU with WebGL 2 / OpenGL ES 3.0, with a 2D canvas fallback.
- Keyboard, gamepad and touch controls.
- Three languages: Italian, Portuguese (Brazil), English (Options → Gameplay → Language).

## How to play

| Way | What to do |
|---|---|
| In the browser | Open https://aiazzone.github.io/super-f1/ |
| From the folder | Double-click `sF1.html`: it holds the whole game in one file. |
| On the local network (LAN) | Double-click `start_lan_server.bat`: the game opens with the match created (see below). |
| On a phone, as an app | Open the site and choose "Install app" (see below). |

## LAN multiplayer

**Who creates the match**
1. Double-click `start_lan_server.bat` (Windows) or run `./start_lan_server.sh`
   (Linux/Mac). Python 3.8 or newer is needed, with no packages to install.
2. The server starts and opens the browser with the game: the match is already created and
   the lobby shows in yellow the address to give your friends (e.g. `http://192.168.1.10:8080`),
   with a **Copy** button.
3. You are the **host** (★): you choose circuit, laps and AI, and start the race.

**Who joins**
- From a PC or phone on the same Wi-Fi, open that address in the browser and choose
  **Play on LAN → Join**.
- If you already have the game open (e.g. `sF1.html` from the folder), choose **Join** and
  type the address; the last addresses used stay as buttons.

A browser cannot start programs on the PC: that is why "Create game", when the game is not
opened from the server, explains how to use `start_lan_server.bat`.

The site on GitHub Pages is served over `https`, and browsers do not let an `https` page
connect to a plain `ws://` LAN server. For LAN games, open the game from the LAN address
(`http://…`) shown by the server, not from the GitHub site.

**Names**: the game picks a fun one from a list of 50 for each language (🎲 to change it,
or type your own). Names are never repeated in a match: a fun name already taken is swapped,
a typed name gets a number ("Luca", "Luca 2").

- Up to 11 drivers; free places go to the AI (it can be switched off).
- Each team can be chosen by one driver only.
- If the host leaves, the next driver becomes host and drives the AI.
- If a connection drops during the race, that car goes to the AI and the race goes on.
- The first time, Windows asks to allow Python on the network: choose **private networks**.
- Different port: `start_lan_server.bat --port 9000`.

## Phone app (PWA)

The game is a PWA: it installs from the browser, opens full screen and works offline.
Browsers allow installing only from an **https** address or from **localhost**, so install
it from https://aiazzone.github.io/super-f1/. From a LAN address like `http://192.168.x.x`
the game works in the browser but does not install as an app.

Android/Chrome: **Install app** button in the game menu. iPhone/Safari:
Share → **Add to Home Screen**.

## Project layout

```
index.html            game page (multi-file version)
css/style.css         style
src/                  JavaScript code, one file per topic
  util.js gl2d.js voxels.js models.js teams.js tracks.js save.js audio.js music.js engine.js input.js
  haptics.js physics.js sim.js weather.js sky.js trackside.js damage.js drs.js ambient.js game.js
  quali.js render.js hud.js celebrate.js radio.js net.js ui.js pwa.js i18n.js main.js
  flags.js circuits.js (generated)
src/lang/             texts of each language: it.js, pt.js, en.js
server/server.py      LAN server: lobby + serving the game files (standard library only)
tools/build.py        builds sF1.html by joining index.html, css and src
tools/make_icons.py   draws the icons (needs Pillow)
tools/make_circuits.py builds src/circuits.js (real circuit layouts) from open GeoJSON data
manifest.webmanifest  sw.js  icons/      install as an app (PWA)
docs/screenshots/     pictures for this page
sF1.html              GENERATED FILE: the whole game in one file
```

The files in `src/` are plain scripts (not ES modules), loaded in order by `index.html`,
so the game also works when opened from a file, without a server.

## Languages

All the texts the player sees are in `src/lang/<code>.js`, one file per language, as a table
of `"key": "text"`. The code asks for a text with `loc('key')`, `loc('key', {n: 3})` for
texts with values (`{n}` in the text), `locl('key')` for lists (radio phrases, fun names)
and `dec(x, 1)` for decimal numbers (comma or point depending on the language).

To add a language:
1. Copy `src/lang/en.js` to `src/lang/<code>.js`, change `LANG.en` to `LANG.<code>` and
   translate the texts (keep the `{...}` placeholders and the HTML tags).
2. Add it to `LANGS` in `src/i18n.js`: `['<code>', 'Native name', 'locale']`.
3. Add the script to `index.html` (after the other `lang/` files) and to the list in `sw.js`.
4. Run `python tools/build.py`.

A missing text falls back to Italian, and then to the key itself, so it is easy to spot.

## Changing the game

1. Edit `index.html`, `css/` or `src/` (never `sF1.html` by hand).
2. Rebuild the single file: `python tools/build.py` (it also renews the app cache name in
   `sw.js`, so phones download the new version).

## Credits and licence

Code, pixel graphics, sounds and music are all generated by the game's own code; there are
no third-party libraries or assets. The fonts (Barlow Semi Condensed, Saira Extra Condensed)
come from Google Fonts under the SIL Open Font License. Teams, drivers and sponsors are
fictional.

The layouts of the real circuits (`src/circuits.js`) are made by `tools/make_circuits.py` from
the GeoJSON files of [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits),
MIT licence, copyright (c) 2019-2025 Tomislav Bacinger. The script widens the tightest corners and
the closest parallel sections a little, because the game's track is wider than a real one.
Super F1 is a fan game and is not associated with Formula 1 or any circuit.
