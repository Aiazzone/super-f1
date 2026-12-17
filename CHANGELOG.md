# Super F1 — Changelog

Every change to the game must be recorded here, newest first.
Since 2026-12-14 (part 4) the code lives in `index.html`, `css/` and `src/`; `sF1.html` is generated
by `tools/build.py`. See `README.md`.


## 2026-12-16

### Chequered flag
- The man with the chequered flag only appears on his platform when the leader is about to
  finish the last lap (the last ~600 px before the line), and waves the flag with big sweeps
  until the end of the race, the free edge of the cloth fluttering. Before, he stood there the
  whole race with the flag rolled up.

### The race is drawn on the GPU
- New `src/gl2d.js`: `GL2D`, a WebGL 2 object with the Canvas 2D calls the race uses
  (transforms, save/restore, globalAlpha, fillRect, drawImage, paths with moveTo/lineTo/arc/
  ellipse, fill and stroke, radial gradients, patterns, fillText, 'lighter' and 'multiply';
  'overlay' approximated). Everything goes to the GPU in large batches, up to 8 textures each.
- Every canvas used as an image becomes a texture once. The ground tiles that get skid marks
  are sent again at most every 100 ms (`_glv`, `_glLazy`, set by `groundCtx`).
- The cars are drawn layer by layer straight on the GPU, outline included (`drawStackLiveGL`);
  the time-trial ghost still goes through the small 2D canvas.
- Textures not used for about 10 s are freed (old circuit, old texts); a lost WebGL context
  reloads the page.
- Without WebGL 2, or with `?gl=0` in the address, the game uses the 2D canvas as before.
- Jetson Orin Nano, Hungary, 1280x720: 2–3 ms a frame instead of 25–37 ms.
- The whole circuit (ground tiles, buildings, shadows, cars) is sent to the GPU during the loading
  screen (`glWarm`); skid marks are sent again at most 4 times a second.

### Steady frames (micro-stutters in Firefox)
- Firefox rounds the frame time to the millisecond (16, 17, 16, 17 ms at 60 Hz): the physics,
  in fixed 1/120 s steps, ran 1 step, then 3, then 1 instead of 2 every frame, and the cars moved
  in jerks (in a test only 257 frames out of 1124 had 2 steps).
- `steadyDt` in `main.js` measures the screen's refresh rate, snaps it to the usual rates
  (30–240 Hz) and counts each normal frame as exactly one period, with the leftover time kept
  half a step from the edge. A frame that is really late still counts its real time.
  Same test: 1128 frames out of 1143 with 2 steps; the rest are frames the browser skipped.

## 2026-12-15 (part 9)

### The 2026 calendar: 24 real circuits
- 20 new circuits, and the 4 original ones now follow the real layouts too: Monza, Monte Carlo,
  Sakhir and Marina Bay (they keep their ids, so the LAN lobby and the saves still work).
  `TRACKS` is in the order of the 2026 calendar, from Albert Park to Yas Island.
- The centre lines come from the GeoJSON files of bacinger/f1-circuits (MIT licence, credited in
  the README). `tools/make_circuits.py` turns them into `src/circuits.js` at 2.2 px per metre,
  opens corners that are too tight for the game's car and pushes apart the parallel sections that
  are too close for the wider track, a little at a time (averaged moves, at most 2 px a round).
- The points are stored as whole pixels; at load they are smoothed, because the rounding jitter
  made straights look bent and left no room for the pit lane.
- The pit lane is now placed on whichever side of the start/finish straight has more room.
  Every circuit has a pit lane; Monte Carlo and Miami only have room for three garages.
- Records, medals and ghosts of the four old layouts are cleared once (`S.trk`), and a
  championship in progress starts again.

### Countries and flags
- `src/flags.js`: pixel flags for the 21 countries of the calendar, from 9 x 6 px upwards.
- Each circuit shows its flag and country name in the track cards, the championship calendar,
  the loading screen and the LAN lobby.
- The country's name and its flag are painted on the run-off in three places of the lap.
- The flags on the grandstand roofs are mostly the country's flag.
- Gulls fly at seaside circuits, butterflies and leaves at park circuits, sand at desert ones
  (checked by theme instead of by circuit).

### Championship length
- New option "Championship": 4 Grands Prix (the four classic circuits) or the full 24-race
  calendar. The chosen calendar is stored with the championship.

### Aerobatic jets and blimp
- The jets are drawn in more detail: swept wings, tail planes, canopy, wing tips and a stripe, and
  a shadow on the ground. Their smoke uses the colours of the host country's flag.
- The blimp is twice as big and flies along the side of the screen (right, or left when the
  helicopter is not around), so it does not cover the track.

### Start lights in pixel art
- The big start lights are now a pixel-art picture drawn on a canvas and scaled by whole pixels:
  five units with bevelled edges and bolts, lamps with rim, hood, LED dots, highlight and a red
  glow when lit, on a striped gantry.

## 2026-12-15 (part 8)

### A livelier TV helicopter
- It now flies with simple physics (it speeds up towards a point and brakes) and follows a random
  plan of moves: filming from the left edge, coming closer to the track, flying ahead of the
  player above the car, then leaving fast by the top or the bottom of the screen, nose first.
- It leans into its moves like a real helicopter (sideways when it slides, nose down when it
  speeds up), with the lower side in shade.
- Now and then it climbs or comes down: higher it looks smaller, with the shadow farther away and
  fainter; lower it looks bigger.

### Birds you can actually see
- At racing speed the birds crossed the view in about a second, so they were never seen. They
  now drift along with the camera like things far away, appear mostly ahead of the car, come more
  often (every 7-18 s) and are bigger. In a test lap they were on screen about a third of the time.

## 2026-12-15 (part 7)

### New invented sponsors with pixel logos
- Six new sponsors on billboards, run-off logos and bridges, each with a small pixel logo before
  the name: KRONOX (watches, a clock), SAETTA (energy drink, a lightning bolt), NOBIL OIL (fuel,
  a drop), GRIPPA (tyres, a tyre), ALBATRO AIR (airline, a plane), CAFFE LAMPO (coffee, a cup).
  All invented: on purpose none imitates a real brand, to stay clear of trademarks.
- The pixel font now has the whole alphabet (C, D, H, J, K, Q, W, Y, Z were missing).

### More extra animations (Options → Graphics → Extra animations)
- Advertising blimp with one of the new sponsors, crossing the sky slowly with its big shadow;
  a blinking light at night.
- Aerobatic jets: five in a V with green, white and red smoke over the grid during the start
  lights, and again when you finish the race.
- When the leader passes a grandstand: a burst of confetti and coloured smoke in the leader's
  team colours (once every 25 s per grandstand).
- Flags in team colours waving on the grandstand roofs, all blowing the same way (the wind of
  the race).
- Seagulls (white, gliding) instead of small birds at Monte Riva; butterflies over the grass at
  the Autodromo del Parco (not at night or in the rain).
- Cars that leave the track throw up grass and leaves (Parco), clouds of sand (Dune Bay) and
  small stones on the gravel.

### Chequered flag man smaller
- He was drawn at twice the size and looked too big: now 1.4 times, just a bit bigger than the
  marshals.

## 2026-12-15 (part 6)

### Grandstands no longer "turn" in the corners
- Every trackside object is drawn in advance at a fixed number of angles. While the view turned in a
  corner, a long grandstand jumped from one angle to the next (every 5.6°, every 7.5° for the
  bleachers) and slid over the ground by several pixels, so it looked as if it was turning.
- Big objects (grandstands, bleachers, pit building) now get the small missing rotation added when
  drawn: their base stays exactly on the ground. They are also drawn in advance at more angles
  (128 / 96 instead of 64 / 48), so the roof moves at most a pixel. New `bakeRest` / `drawAtlas`
  in `src/voxels.js`.

### Bigger ponds
- Ponds are now about twice as big (up to about 220 × 125 px); where a big one does not fit, a
  smaller one is tried. More glints on the water and more trees on the bank.

### Extra animations (new option)
- Options → Graphics → "Extra animations", on by default. New file `src/ambient.js`.
- Birds: now and then a flock (in a V or loose) or two or three birds cross the screen high above
  the circuit, flapping and gliding, with their shadow on the ground. None at night, fewer in the
  rain.
- TV helicopter: it hovers at the left edge of the screen, away from the racing line, turned
  towards the player's car with a blinking recording light; after a while it flies off and comes
  back later. On narrow phone screens it stays higher, above the cars. Not shown in the menu demo.

## 2026-12-15 (part 5)

### Published on GitHub
- Public repository https://github.com/Aiazzone/super-f1, with the game playable on GitHub Pages
  at https://aiazzone.github.io/super-f1/.
- Licence check before publishing: all code, graphics, sounds and music are made by the game's own
  code, with no third-party libraries or assets; the only external resource is Google Fonts
  (SIL Open Font License), loaded by link. Teams and drivers are fictional.
- Everything on GitHub is in English: README (with screenshots in `docs/screenshots/`), this
  change log, file names (`avvia_server_lan.bat/.sh` are now `start_lan_server.bat/.sh`), the
  server console messages, the app manifest and the page description.

### Languages: Italian, Portuguese, English
- New "Language" option, first row of Options → Gameplay. The first time, the game picks the
  browser's language (English when it is none of the three). Changing it takes effect at once,
  also in the middle of a race.
- All texts moved out of the code into `src/lang/it.js`, `pt.js`, `en.js` (about 350 texts each),
  read through `loc()` / `locl()` in the new `src/i18n.js`; decimal numbers use the language's
  separator (`dec()`). The README explains how to add a language.
- Translated too: team radio phrases and the spoken lap time (the voice uses the speech synthesis
  of the chosen language), team and circuit descriptions, weather messages, the standings board,
  the LAN screens and the server's error messages.
- The 50 fun names for LAN players exist in each language; the server swaps a name already taken
  with one from the player's own language.
- The LAN server now also serves the `src/lang/` folder.

## 2026-12-15 (part 4)

### Damage for AI cars too
- With the "Damage" option on, opponents get damaged too: hits against walls and contact between
  cars (even between two AI cars) take away health just as they do for yours.
- A damaged AI car loses power (up to 10%) and smokes below 35%.
- Below 45%, with more than a lap and a bit still to go, the AI pits for repairs. These stops show
  up like the others (BOX tag in the standings, a message if the car is close to you).
- The AI never explodes: health never drops below 15%, so races don't empty out.
- Still excluded in LAN, as before.

### Bigger, deeper grandstands
- Covered grandstands: 12 rows of seats instead of 8, deeper (40 px instead of 26), taller and
  longer (128 px instead of 112).
- Open grandstands: 9 rows instead of 6, 88 px long instead of 80.
- The crowd, the flashes and the crowd noise follow the new sizes.

### The chequered flag man
- On the grass next to the finish line, on the side opposite the pits, on a platform. He is drawn
  at double size so he can be seen.
- During the race he holds the flag furled; from the leader's last lap until the end he waves the
  chequered flag.

### Car parks and ponds
- 2-3 **car parks** per circuit, on free ground:
  - tarmac with white lines, two rows of spaces;
  - cars in 8 colours, now and then a bus (yellow, white or blue) across three spaces;
  - empty spaces (35% to 80% full).
- 1-3 irregularly shaped **ponds**, with a bank, darker water in the middle, reflections and a few
  trees on the shore. Sand around them at Dune Bay, dark water at night at Neon Bay.

### Rain: stronger effect and downpours
- Checked: rain already reduced grip in corners and under braking, made the wheels spin at the
  start and lowered top speed. Measured with the reference car: lap 3.5-4% slower in medium rain
  and 6-9% slower in full rain.
- Made more pronounced:
  - grip and braking -40% in full rain (previously -30%);
  - top speed -6% (previously -4%).
- The lap is now 5-7% slower in medium rain and 9-12% slower in full rain; top speed drops from
  318 to 300 km/h.
- **The weather can start and then stop** (10-lap races, Weather "Changeable"):
  - if the race starts dry, rain arrives in 40% of cases; in half of these it is a downpour that
    then stops and the track dries out;
  - if it starts wet, the rain stops in 45% of cases; sometimes it then starts again.
  - Over 400 draws: 58% no change, 13% rain that stays, 13% downpour, 11% rain stops,
    5% stops and starts again.
- Fixed: the race progress measure (also used for the sunset) already started at 10% at the
  start; it now starts from zero.

## 2026-12-15 (part 3)

### "Install app" button always the same
- Previously it only appeared when the browser offered installation. Chrome offers it a moment
  after loading (so the button "popped up" late), does not offer it again for a while after a
  refusal, and does not offer it if the app is already installed; Safari and Firefox never offer
  it. That is why it was sometimes there and sometimes not.
- Now it is always there when installation is possible:
  - from `https://` or `localhost`;
  - on iPhone/iPad;
  - and not when the game is already open as an app.
- If the browser does not offer installation, the button explains how to do it from the browser
  menu.
- It stays hidden when installation is not possible: opened from a file (`sF1.html` with a
  double-click) or from a LAN address `http://192.168…`, which browsers do not consider secure.

### Messages higher up
- Pop-up messages ("X (P2) in the pits", fastest lap, record, fuel, etc.) are no longer in the
  middle of the screen above the car: they sit at the top, below the corner sign.
- On a phone in portrait they sit below the team radio; in landscape to the right of the radio,
  so they don't overlap.

### Visible marshals
- Previously very few appeared: almost all the chosen spots fell on the cell occupied by the
  barrier and were discarded. Now they stand a few pixels further back and there are many more
  (36 to 67 per circuit, previously 8-16).
- Two per corner (before and inside the corner) and along the straights, sometimes in pairs.
- Bigger figure, with a dark outline, and a small flag (yellow, green or blue) towards the track,
  which they wave now and then.

### Fuel, tyres and damage in one panel
- The separate boxes become a single panel with three bars stacked: **fuel**, **tyres**,
  **damage**. To the left of each bar is its icon (pump, tyre, spanner), to the right the
  percentage, below the bar the detail (laps of fuel, grip, car condition).
- Only the active rows appear: fuel and tyres with the "Fuel and tyres" option, damage with the
  "Damage" option.
- A row in alarm flashes with a red border.
- Tyres now have a bar like the others, instead of the four little tyres.
- The team radio and the corner sign move automatically below the panel, which changes height
  with the number of rows (on PC, large screens and phones).

### Car damage (new option)
- Options → Gameplay → **Damage** (Off by default).
- New **Car** box next to fuel and tyres, with the "health" bar (Intact / Light damage /
  Damage: box now / Heavy damage).
- Every hit against walls or other cars takes away health, in proportion to the impact speed.
- Below 40%: a message and the radio call "Box". A damaged car loses up to 10% of power and,
  below 35%, smokes.
- In the pits the car is **repaired** (even without the fuel and tyres option: in that case the
  pit stop is repair only, just over a second).
- At **0%** the car is destroyed: explosion, smoke and flames, race lost. After 2.5 seconds the
  team principal comes on the radio with a random line to console you; then the results, with
  "Retired".
- Only for your car, in single races and championship (not in LAN, time trial and qualifying).

### Longer pits and car straight in the pit box
- The pit lane is longer: 119 px between one pit box and the next instead of 71 on the Parco,
  Monte Riva and Dune Bay circuits. At Neon Bay the space is limited by the nearby track and it
  stays as it was.
- When stopping, the car is straightened and centred in the pit box, parallel to the lane.
- The pit stop costs a little more (about 15-16 s instead of 12).

### Livelier trackside
- Continuous **tyre walls**, 2 or 3 rows deep, along the whole outside of slow corners (from the
  start to the end of the corner).
- **Marshals** in orange overalls with a reflective stripe: next to the posts and along the
  straights, sometimes in pairs; now and then they raise an arm.
- **Photographers** mostly at corner exits: they fire their **flash** as the cars go by.

### Effects
- More pronounced **DRS**: more speed lines, longer, and the screen edges darken (tunnel effect).
- **Hits**: the screen edges turn red, appearing quickly and fading slowly; the harder the hit,
  the more intense the red.

## 2026-12-15 (part 2)

### Multiplayer: Create game / Join
- **New screen**: two big choices, as in other games, **Create game** and **Join**, plus the
  driver name.
- **Create game**:
  - if the game was opened from the server, it creates the game and you become the host;
  - if the game was opened from a file and the server is already running on this PC, it offers
    **Open from server**;
  - otherwise it explains to start `start_lan_server.bat` (or `.sh`). A browser cannot start
    programs on the PC.
- **One-click start**: `start_lan_server.bat` / `.sh` start the server and open the browser with
  the game **already created** (server option `--open`, page `?lan=create`).
- **Address to share**: in the lobby a yellow "Invite your friends" box shows the addresses, with
  a **Copy** button. Home network addresses (192.168…) come before VPN addresses.
- **Join**:
  - opened from the server, it shows the game in progress (host, drivers, race in progress) and
    the **Enter** button;
  - opened from a file, you type the address (port 8080 is added automatically). The game first
    checks that there is a game and otherwise explains the problem;
  - the last 4 addresses used stay as buttons.
- **Fun names**:
  - the game picks a name out of 50, such as "Turbo Tortoise", "Captain Kerb",
    "Fastest Lap Owl";
  - 🎲 draws another one; you can also type your own, up to 20 characters, even from the lobby;
  - names are not repeated within a game: a fun name already taken is swapped for a free one, a
    hand-typed name gets a number ("Luca", "Luca 2").
- **Server**:
  - new page `/api/info` (addresses, drivers, host, race in progress), readable even by the game
    opened from a file;
  - unique names handled by the server.

### Light and weather that change during long races
- Only in races of **10 laps or more** (single race and championship), never at Neon Bay
  (night race).
- **Light**, chosen at random for each race:
  - in 45% of cases it stays daytime;
  - otherwise the sun goes down as the race goes on: first a golden light, then the reddish
    sunset with the glare of the low sun from the west, which turns with the camera;
  - how early it starts and how far it goes are also random: not every race reaches full
    sunset;
  - message "The sun is going down".
- **Weather**, only with Weather "Changeable":
  - if the race starts dry, rain arrives in 35% of cases between 25% and 60% of the race;
  - if it starts wet, the rain stops and the track dries out in 40% of cases;
  - the change is gradual: grip, braking, spray, drops and noise follow the wetness step by
    step;
  - messages "Rain is coming!" / "The rain is stopping".
- **In LAN** the light is drawn by the server, so it is the same for everyone. Weather in LAN
  stays dry as before.

### Drop-shaped drops on the lens
- No longer round and big ("Christmas baubles"): now they are real drops, small, about twice as
  wide as the trail (3-4 pixels), with a round head at the bottom and a thin tail at the top.
- They stretch as they slide. The trail of droplets is unchanged.

### Podium celebration always on
- Removed the "Podium celebration" option (Options → Graphics): trophy and confetti always
  appear when you finish in the top three.

## 2026-12-15

### Rain: drops on the lens instead of splashes on the ground
- **Removed** the splashes on the tarmac: with the camera always moving they could not be seen.
- **Lightened** the streaks of falling rain (about 40-110 instead of 90-260).
- **Drops on the camera lens**, now the main effect:
  - they land, stay still and slowly grow;
  - now and then one gets heavy, or the speed knocks it loose, and it slides down wobbling: it
    collects the drops it meets and leaves a fading trail of droplets;
  - the faster you go, the more often they set off and the faster they run;
  - inside each drop you see the track upside down and magnified, as in a real drop of water,
    with a highlight at the top and a dark edge at the bottom;
  - those that stay still for a long time evaporate.

### Qualifying: going off track no longer invalidates the lap
- In qualifying the lap stays valid even when you go off with the wheels or rejoin the track
  with **R**: the penalty is the time lost.
- In **time trial** the rule stays, to keep records and medals clean.

### Touch controls in portrait
- The four buttons scale with the screen width (at most 86 px): on narrow phones or with system
  zoom (e.g. Galaxy S20 FE with the Chrome bar) steering and brake no longer overlap.
- The "Box" sign moves up above the buttons according to their height.

### Manual DRS
- New **DRS** option (Options → Controls): **Manual** (default) or **Automatic** (as before).
- Manual: DRS opens with the **DRS** button (touch), **E** or **Shift** (keyboard), **X** or
  **RB** (gamepad), inside the DRS zone or just before the line.
  - in a race: from lap 2, without the 1 s rule, with a fixed number of uses per race,
    laps / 2 rounded up + 1 (3 laps: 3 · 5 laps: 4 · 8 laps: 5 · 10 laps: 6);
  - one use per zone; it closes under braking, off track or at the end of the zone;
  - in qualifying uses are unlimited;
  - the AI has the same uses: it spends them to attack (within 1 s) or when it has more than
    the laps remaining.
- Touch button above the throttle (in portrait) or to the left of the brake (in landscape):
  flashing green when it can be opened, solid when open, off with no uses left; it shows the
  uses remaining. The DRS box next to the speed also shows the uses.

## 2026-12-14 (part 9)

### Qualifying
- New **Qualifying** option (Options → Gameplay, on by default), for single race and
  championship:
  - alone on track: an out lap and **2 timed laps**;
  - cutting the track invalidates the lap; DRS is free in its zones;
  - at the top the provisional position, the pole time and the gap to your best lap;
  - team radio when you take provisional pole.
- The opponents' times come from the same race physics: before the session each AI car does a
  flying lap on its own, in the same weather, plus a small variation (±0.5%). Calculation:
  60–90 ms per track.
- At the end there is the **starting grid** with the gaps to pole. Buttons: "Start the race",
  "Repeat qualifying", "Menu". From the pause menu: "End qualifying".
- Without a valid lap you start last.
- In the championship the qualifying grid replaces the reverse standings order (which remains
  if qualifying is off).
- "Play again" after the race also repeats qualifying, with new weather.
- There is no qualifying in LAN.

### Rain
- New **Weather** option (Options → Gameplay): Clear, Changeable (rain in about one race in
  three, default), Rain.
- The weather is drawn once per event and applies to qualifying and race. The loading screen
  announces it ("Rain", "Heavy rain"), and at the start the lost grip is shown.
- **Effects on driving**, for everyone, AI included:
  - up to 30% less grip and braking;
  - less traction below 150 km/h;
  - top speed −4%.
  The AI brakes earlier and takes corners more slowly, in the same proportion.
- **Tested**: 5-lap races on the 4 tracks. In the wet the lap is 5–9% slower, no car gets
  stuck.
- **On screen**:
  - slanting rain, denser and faster when you go fast;
  - splash rings on the ground;
  - drops on the "lens" that slide and get swept away by speed;
  - darker, bluish light;
  - spray behind the cars.
- Rain icon next to the lap counter, and the sound of rain under the engine.
- Time trial and LAN are always dry. In the menu demo it sometimes rains.

### Vibration
- New **Vibration** option (Options → Controls, on by default). Vibration for:
  - hits against walls and cars, stronger for harder hits;
  - kerbs (short taps) and grass or gravel (rough vibration);
  - braking at the limit;
  - the start lights and the start;
  - DRS opening.
- Works on Android phones and on gamepads with vibration (Chrome, Edge). On iPhone the browser
  does not allow it.

### Automatic DRS
- **Zones**: one or two per circuit, on the longest straights (from 213 to 800 m). They are
  marked by a dashed white line with "DRS" written on the tarmac, and in green on the minimap.
- **When it opens**, by itself:
  - in a race, from lap 2, if you enter the zone less than 1 s behind the car ahead;
  - in qualifying, in every zone.
  It closes when you brake, go off track or the zone ends. It applies to the AI too.
- **Effect**: less air resistance and top speed +7.5% (about +25 km/h).
- **What you see**:
  - on the car the rear wing flap lifts;
  - for you: a green flash at the screen edges, white and green speed lines rushing past, air
    trails from the wing tips;
  - a rush of air, a beep and a small camera shake;
  - next to the speed the word **DRS**: grey, flashing green when you are within range, solid
    green with green km/h when it is open.
- In LAN you also see the other drivers' open flaps.

## 2026-12-14 (part 8)

### Panels with rounded corners
- Team radio and standings have the **top-right and bottom-left** corners rounded (16 px,
  22 px on a large screen); the other two stay almost square.

### HUD on phones (tested on Samsung Galaxy S20 FE, 412 × 915)
- **Portrait**: the standings are more compact (150 px instead of 168, short rows): before
  they took up almost half the screen, now 205 px of height instead of 383. The radio uses the
  space freed up.
- **Landscape**, where the controls overlapped:
  - fuel and tyres covered the timer: now they sit below the position, without icons;
  - the standings covered Brake and Throttle: now they sit at the top right, next to pause,
    with compact rows, and end above the buttons;
  - smaller radio (290 px), below fuel and tyres;
  - the "››› BOX" sign goes to the bottom centre, between the buttons;
  - pit stop panel higher up and smaller.
- Nothing changes on PC, except the corners.

## 2026-12-14 (part 7)

### Smarter pit strategy for opponents
- **Problem**: with the previous consumption, only laps 3 and 4 were useful for a single stop.
  Opponents ended up pitting almost all together, and far from the camera: the player could
  not see them.
- **Consumption**: from 13.5% to 11% of the tank per lap. With the initial 62% you can do about
  6 laps, and the single stop falls between lap 2 and lap 5.
  - Those who stop early take on more fuel: longer stop and heavier car.
  - Those who go long stop briefly, but run longer on worn tyres.
- **Race plan**: at the start each opponent is given a stop lap, spread across the whole
  possible window.
- **Decision on every lap**, just before the pit entry:
  - it stops straight away if the fuel is not enough for another lap, or if the tyres are below
    22%;
  - it does not stop if the fuel lasts to the flag and the tyres hold up;
  - it does not stop too early: afterwards, one full tank must last to the end;
  - **anti-queue**: if a car ahead or alongside (within 3.5 s) is entering or already in the
    pit lane, it stays out one more lap, only once;
  - **undercut**: if it is less than 1.5 s behind the car ahead and that car has not stopped
    yet, sometimes (50%) it brings its stop forward by a lap. Never on the first lap.
- **Tested**: 10-lap races on the 4 tracks. Stops range from lap 2 to lap 6, at most 4 cars on
  the same lap (previously up to 6). Nobody runs out of fuel.

### You can see who is pitting
- In the standings a yellow **BOX** tag next to anyone in the pit lane.
- When the leader or a driver two places or fewer from you stops, the message
  "Okoro (P2) in the pits" appears, and the standings open.

## 2026-12-14 (part 6)

### Interactive pit stop
- First the tyres are changed (0.9 s), then fuel goes in at a constant rate: a full tank takes
  3 s, so the more fuel you need, the longer you wait.
- In the middle of the screen a pulsing message tells you to press **Accelerate** (on phones
  **Throttle**) to stop refuelling and leave.
  - You cannot leave before the tyres are on: meanwhile the message says
    "Changing tyres…".
  - If you were already holding the throttle when you arrived, you have to release it and press
    it again, so you don't leave by mistake.
  - If you press nothing, the stop ends by itself with the fuel needed.
- The pit stop panel shows the fuel going in ("+30% of 62%") and, on exit, how much went in if
  refuelling was cut short.

### Pixel mechanics
- In front of each garage six mechanics wait in the team's overalls.
- When their car arrives they take position:
  - four at the wheels: the old tyre comes off and the new one (red rim) goes on;
  - one with the fuel nozzle and hose, with a few drops;
  - one with the lollipop board: red, green when you can leave.

### Pit entry and exit
- Entry and exit are longer (up to 46 and 36 track segments, previously 24 and 18) and the lane
  widens with a smooth S-shaped curve.
- The area between the track edge and the lane is tarmac: previously it was grass and the entry
  looked short.
- **"››› BOX" sign** at the bottom right as you approach:
  - animated arrows and metres left to the entry (from 420 m);
  - below 60 m it flashes yellow, and "Enter now" when you are inside the flared entry.
- **Tested**: 10-lap races on the 4 tracks. About 12 s are lost in the pit lane (7.5 s at
  Neon Bay).

### Panels and menus on large screens
- From 1000 × 620 px up the panels are bigger:
  - 520 px radio: 104 px face, 36 px name, 25 px lines;
  - 360 px standings; fuel and tyres with 32 px values; pit stop panel.
  Up to 1600 px wide, fuel and tyres sit below the position, so as not to cover the timer.
- From 1600 × 860 px they grow further (620 px radio, 420 px standings). The large standings
  rows are used only when the height fits 11 drivers.
- **All menus are centred on the screen**, with the game darkened around them, more at the
  edges than in the middle. On large screens they scale up (×1.2, ×1.35, ×1.8); the Team screen
  already sizes itself.

### Audio
- **Menu theme**: an original 8-bar tune, generated by the game (melody, bass, arpeggio, drums).
  It starts at the first touch or key press, because browsers don't allow sound before that,
  and stops in races and in pause.
- **Crowd**: a murmur of voices that rises near the grandstands, with random roars and a roar at
  the start.
- Two new entries in Options → Audio: "Menu music" and "Crowd".

### Icon
- New icon: the whole background is a **chequered flag**, with **sF1** in the centre in red
  pixel letters with a white outline and a thin dark line, so it reads even on the white squares.
  The car is gone.
- It is drawn by `tools/make_icons.py`, which creates the app's 4 icons.
- The single file `sF1.html` has the same icon embedded for the browser tab.

## 2026-12-14 (part 5)

### 11 cars in the race
- Three new made-up teams, each with livery, AI driver and team principal for the team radio:
  - **Vulcano Corse**, burgundy/orange, driver A. Moretti;
  - **Aurora F1 Team**, light blue/white, driver E. Lindgren;
  - **Sole Motorsport**, yellow/black, driver R. Costa.
- There are 11 cars on the grid: you start from the middle.
- Championship: points down to 10th place (25, 18, 15, 12, 10, 8, 6, 4, 2, 1).
- In LAN up to 11 drivers can play.

### Faster opponents in corners
- Each level has a cornering speed factor for the AI: Easy +2%, Normal +3.5%, Hard +5.5%. The
  AI also gets the grip it needs to hold its line.
- Compared with before, at Monza the AI's median lap drops by about 0.5 s on Normal and 0.4 s on
  Hard; on Easy almost no change.

### Fuel and tyres (Options → Gameplay)
- With the option on, races (single, championship, LAN) are **10 laps**.
- **Fuel**:
  - you start with 62% of the tank, about half the race, as in the refuelling era of F1;
  - consumption depends on distance covered and how hard you accelerate;
  - with a full tank the car is a little heavier (up to −5% acceleration);
  - when empty only 25% of the power remains, enough to reach the pits.
- **Tyres**: they wear every lap, more when sliding, braking at the limit and off track. Grip
  drops slowly down to 50%, then faster.
- **Boxes at the top**:
  - fuel: percentage, bar and laps remaining;
  - tyres: four coloured tyres, percentage and grip.
  The box flashes when you need to pit.
- **Warnings**: a message and team radio ("Box, box!") when the fuel is not enough to reach the
  end or the tyres are finished.

### Pit lane and pit stops
- Every circuit has a pit lane next to the finish straight:
  - flared entry with the white line;
  - fast lane plus working lane, behind the pit wall;
  - 11 pit boxes in the team colours;
  - garages in a row;
  - exit that rejoins the track.
- You enter by driving into the flared entry. From there the car drives itself: 120 km/h
  limiter, stop at its own pit box, service, departure until it rejoins the track.
- **Stop duration**:
  - refuelling is linear, 3 s for a full tank: the more fuel needed, the longer it takes, at
    most 3 s;
  - tyres are changed in the same time (0.9 s);
  - the stop lasts the longer of the two, plus 0.3 s.
  A panel shows fuel added, seconds and progress.
- The fuel added is what is needed to finish the race, plus a margin.
- The AI pits too. Each car has its own strategy: those who stop earlier take on more fuel and
  stop for longer. Sometimes they make two stops if their tyres run out.
- In the pit lane cars do not collide with each other, so nobody gets stuck behind a stationary
  car.
- Without the option the pit lane is still drawn but closed.
- **Tested**: full 10-lap races on the 4 tracks. All 11 cars stop, with stops of 2.1–2.7 s and
  about 14 s lost in the pit lane (11 s at Neon Bay); none runs out of fuel.

### F1-style start lights
- At the top the start lights appear in large size, with five groups of four lights. The two
  lower lights of each group light up red one at a time, then all go out together and the race
  is on.
- The same lights also come on on the gantry above the grid, on track.

### Team radio: single-line voice
- The spectrogram is replaced by a **single vibrating line** (oscilloscope) in the team colour,
  with a glow, that follows the volume of the voice.

### Bigger panels on PC
- On screens of at least 1000 × 620 px:
  - the radio goes from 320 to 440 px, with a bigger face, 30 px name and 21 px lines;
  - the standings go from 212 to 300 px, with 17–18 px times.
- Phone in portrait: fuel and tyres below the timer, pit stop panel at the bottom above the
  buttons, radio next to the standings.

## 2026-12-14 (part 4)

### Module structure
- The single file is split into:
  - `index.html`, i.e. the page;
  - `css/style.css`;
  - 18 files in `src/`, one per topic: tracks, models, physics, rendering, HUD, radio,
    network, menus…
- They are plain scripts, loaded in order, so the game also opens with a double-click without
  a server.
- `tools/build.py` (standard Python only) rebuilds `sF1.html` with the whole game in one file.
- No gameplay changes: test races give the same results as before.

### Installable app (PWA)
- `manifest.webmanifest`, icons (pixel car on a dark track) and `sw.js`.
- The game installs from the browser, opens full screen and works offline.
- New **Install app** button in the menu, when the browser allows it.
- The build changes the cache name automatically, so the installed app updates.
- An https or localhost address is required; from a file or from `http://192.168.x.x` the game
  works, but does not install.

### LAN play
- New **server** `server/server.py`, Python standard library only, nothing to install. It does
  two things:
  - serves the game to browsers on the network;
  - runs the lobby over WebSocket.
- Start: `start_lan_server.bat` (Windows) or `start_lan_server.sh` (Linux/Mac). The window
  shows the addresses to open.
- New **Play on LAN** menu: driver name, lobby with the list of drivers and their status
  (ready, racing, viewing results), team choice (one per driver).
- The host (★) chooses circuit, laps, AI opponents (yes/no) and AI level, then starts the race.
- Up to 8 drivers; with AI on, free places go to AI drivers.
- In the race:
  - each browser simulates its own car and sends it 20 times a second;
  - the host also simulates the AI;
  - the other cars are interpolated with a 100 ms delay so they move smoothly;
  - above the other drivers' cars is their name.
- The start lights go out together for everyone, with the same random wait.
  The finishing order is decided by race times.
- Network pause menu: the race does not stop; you can resume or quit.
- Special cases:
  - if the host leaves, the next driver becomes host and takes over the AI;
  - anyone who quits is removed from the others' race;
  - if the connection drops, the opponents switch to local AI and the race continues.
- After the finish: **Back to lobby** for the next race.
- Standings, team radio, position panel and results show the names of network drivers.

## 2026-12-14 (part 3)

### Photographers' flashes in the grandstands
- When the car on camera passes close to a grandstand, camera flashes go off in the stands: the
  closer you get, the more flashes. Only in the stretch of grandstand near the car.

### Team radio
- When you set the **fastest lap** in a race (or a **record** in time trial) a dark "Team radio"
  panel appears on the left with your team's **team principal**.
- Eight made-up team principals, one per team, each with their own **pixel art portrait**
  (hair, beard, glasses, headphones in the team colours) and a mouth that moves while they talk.
- While they talk a **spectrogram** scrolls in the team colours and the text appears below in
  white, letter by letter.
- 22 messages for the fastest lap and 4 for the record, with the lap time; they don't repeat
  soon after.
- New setting **Audio → Team radio**:
  - *Mute*: panel and text only;
  - *Radio* (default): a synthetic radio-effect "voice" (filtered syllables, crackle and a final
    beep), different for each team principal;
  - *Voice*: actually reads the line with the system's Italian speech synthesis, if available.

### Race standings
- On every pass over the finish line and halfway through odd laps a panel appears on the right
  with **everyone's positions** and the **gap to the leader** (in seconds, or in laps if lapped),
  updated in real time. Your row is highlighted in red with "YOU".
- Panels enter and leave with an **unrolling** animation: first a thin strip that widens, then
  it opens downwards; the standings rows come in one after another. With "reduce motion" on in
  the system the animations are disabled.

## 2026-12-14 (part 2)

### 2026-style cars
- New voxel model, still pixel art, with the proportions of the 2026 F1 cars: narrower and with
  a shorter wheelbase (38 × 15 voxels ≈ 5.5 × 1.9 m at game scale).
- Details: flat floor and diffuser, simple front wing with active flap, rear wing with active
  flap and endplates, halo, "Coke bottle" sidepods with air intakes, airbox above the driver,
  fin, mirrors, suspension, 18" wheels, rear light. Livery in each team's three colours.

### Team: bigger preview and real data
- The preview car is bigger and can be **rotated by dragging** it with the mouse or a finger;
  after 2 seconds it starts spinning by itself again.
- There are now **five** stats and they match exactly what the race physics uses:
  - **Top speed** (km/h or mph);
  - **Acceleration**: 0-200 km/h time;
  - **Braking**: metres from 300 to 100 km/h (new parameter, now used under braking);
  - **Cornering grip**: lateral grip compared with the average;
  - **Agility**: how quickly the car rotates (new parameter, now used in steering).
- The bars compare the eight cars with each other (the strongest full, the weakest short); the
  numeric value is shown next to them.
- **Smaller differences**: each parameter varies by at most about ±1.5% (previously up to 5%).
  0-200 time between 0.90 and 0.92 s, top speed between 326 and 335 km/h.
  The characteristics described by each team are respected (e.g. Tempesta: the fastest in a
  straight line but the worst under braking; Foresta: the most agile, weaker acceleration;
  Onyx: the best under braking).

### Longer grandstands
- Covered grandstands are twice as long (112 px instead of 56), with stairs between the
  sections, roof pillars every 18 px and advertising on the parapet. Open grandstands go from
  40 to 80 px.
- Where a long grandstand does not fit (tight corners, little space) two short sections are
  placed instead.
- The main straight and the slow corners have continuous rows of grandstands.

### Advertising
- **On the ground**: logos painted on the run-off areas (grass, sand, tarmac), in groups of
  three, oriented to be read from the car.
- **Above the track**: up to 6 gantries per circuit on the straights: gantries with banners and
  footbridges, with the sponsor name readable as you pass underneath.
- The sponsors are made up (Super F1, Turbola, Pneuma, Velox, Gomma, Volta, Blu Mare,
  Gran Premio) and written in a 3×5 pixel font, in the game's style.

### Technical
- Banner text is drawn as billboards facing the camera: the vertical faces of the layered
  models are only 1 px tall per layer, which is not enough for letters.
- Large objects are drawn even when they are partly off screen, so long grandstands don't pop
  in suddenly.

## 2026-12-14

### Name
- The game is now called **Super F1** (page title, menu logo, description).
- Saves use a new key (`superf1.v1`): the records, ghosts and medals of the old "Apex GP" were
  tied to the old layouts and are no longer valid.
  Everything starts from zero. The championship restarts from the first GP.

### Car selection (Team)
- The rotating car is now **in the centre of the screen**, bigger, with arrows on both sides.
  Team name, stats and colours are centred below the car.
- The block is also centred vertically. On phones in landscape (short screens) car and data go
  back to side by side, so you don't have to scroll.

### More realistic circuits
- The four circuits have been redrawn on the real layouts, described as a driver would describe
  them: straights and corners with angle and radius.
  - **Autodromo del Parco** (inspired by Monza): main straight, first chicane, Curva Grande,
    Roggia, the two Lesmos, Ascari and Parabolica. 3.6 km.
  - **Circuito di Monte Riva** (inspired by Monte Carlo): Sainte Dévote, the climb, Massenet
    and Casino, Mirabeau, hairpin, Portier, tunnel, chicane, Tabac, swimming pool, Rascasse.
    2.3 km.
  - **Dune Bay International** (inspired by Sakhir): hairpin turn 1, fast twisty section in
    the middle, long straights, sand run-off areas. 2.8 km.
  - **Neon Bay Night Race** (inspired by Marina Bay, at night): 90° corners, bridge, hairpin,
    esses under the grandstands. 2.6 km.
- **Track/car proportions**: track width is now per circuit and in proportion to the car
  (about 2.1–2.7 car lengths, as in real life): 88–90 px on permanent circuits, 70–76 px on
  street circuits (previously 72 px everywhere).
- Hairpins have a minimum radius tied to the track width, so the inner edge does not fold over
  itself.
- Laps are longer (about 33–44 s against ~25 s before). The race length options are now 3, 5,
  8, 10 laps (default 3).

### Circuit buildings instead of houses
- Removed the blocks of flats and skyscrapers. In their place are circuit buildings:
  - **covered grandstands** along the main straight and on the outside of slow corners;
  - **open grandstands** on the inside of corners and along the straights;
  - **pit building** with the teams' roller shutters, glass-fronted hospitality suite and the
    **pit lane** drawn in front;
  - **control tower** near the finish line;
  - **paddock** with the teams' **motorhomes** and **hospitality tents**;
  - **big screens** facing the grandstands, **TV camera towers**;
  - **advertising bridges** over the long straights.
- Concrete/tarmac hard standing is painted under grandstands and buildings.
- Trees, lamp posts and parasols fill the remaining free space.

### Trophy and podium celebration
- If you finish **1st, 2nd or 3rd**, a rotating voxel **trophy** appears in the centre of the
  screen, **gold, silver or bronze** according to your position, with rays of light, the
  caption ("Victory!", "2nd place", "3rd place"), a **shower of confetti** (burst from the
  centre, two cannons from the bottom corners, then rain from above) and a fanfare.
- With a podium the results screen arrives after 6 seconds instead of 3, so you can enjoy the
  celebration; confetti keeps falling over the standings.
- Winning the **championship**, the gold trophy also appears on the final standings.
- It can be turned off in Options → Graphics → "Podium celebration".

### Options split into tabs
- The options are organised into tabs: **Gameplay**, **Graphics**, **Audio**,
  **Controls**, **Data**.
  - Gameplay: difficulty, steering.
  - Graphics: camera, speed units, podium celebration.
  - Audio: audio on/off.
  - Controls: touch buttons, keyboard and gamepad summary.
  - Data: reset progress.

### Adjustable steering
- New **Steering** option (Options → Gameplay), for keyboard and touch buttons:

  | Profile | Turn-in | Return to centre | Steering removed at top speed | Response |
  |---|---|---|---|---|
  | **Classic** | 6.5/s | 6.5/s | 25% | linear: identical to before |
  | **Direct** | 14/s | 16/s | 15% | linear, sharp and immediate |
  | **Soft** | 3.6/s | 5/s | 35% | linear, gradual |
  | **Progressive** | 5/s | 12/s | 20% | curve (exponent 1.8): precise on small inputs |
  | **Assisted** | 7/s | 9/s | 50% | linear, very stable in fast sweepers |

  "Turn-in" is how quickly the wheel reaches full lock while you hold the key,
  "return" how quickly it straightens when you let go or switch direction.
- The gamepad analogue stick does not change: it always stays direct.

### Technical
- The track ground is drawn in 256 px "tiles" only where needed (track, run-off areas, hard
  standing); the rest is a repeating pattern drawn on the fly. With the larger tracks memory
  stays contained, and only one painted circuit is kept in memory at a time. Measured rendering
  is slightly faster than before.
- The ground has a smooth, seamless colour variation instead of the random patches (which could
  not be split into tiles).
