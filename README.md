# Vibe Tribe 3D kit

A curated, license-clean 3D prop library for the Vibe Tribe world (DollarVibeClub Solo Buildathon). It includes props for every room in the brief's ten demo projects, the Tribe Center arch, a shared clickable **mainframe** and animated visitors.

## Why every asset is CC0 or original

If you win, the brief says DollarVibeClub takes ownership of the project and can **sell it**, and you must hand over "any third-party licenses". So the kit only uses:

- **CC0 models**: Kenney, KayKit (Kay Lousberg), Quaternius, CreativeTrio, scaranto and reyshapes, via the official packs and Poly Pizza. Each license was checked on its source page or in its `LICENSE.txt`.
- **Original models**: the arch, video camera, desk phone, whiteboard and mainframe. They are built from code in `tools/make_originals.py`, so they are yours to transfer.

`LICENSES.md` lists every file with its author, license and source URL. It is generated from `models/manifest.json`.

## Playable world: `world.html` (an archipelago, drawn style)

**Islands behind other islands stand higher, like an amphitheatre.** Each extra bridge away from the plaza raises an island 2.6 m on a rock plateau, and its bridge ramps up to it, so you can see it over the island in front. HQs are kept to 1–3 storeys for the same reason.

**Every project is an island.** Tribe Center sits on a big island in the middle of a river, with the gold arch, a plaza, a fountain and a ring road. Each approved room is its own island, joined by an arched wooden bridge to the island it grew from (the plaza or a neighbour). The arch is high enough for boats to pass under. The layout follows the brief's square grid: the ten demo projects sit on the cells from page 10.

**Intro** (`js/intro.js`):
- **Title screen:** the live world orbits behind it. The tribe emblem draws itself, the VIBE TRIBE letters pop in, and once loaded the screen pulses PRESS ANY KEY.
- **Opening cinematic** (about 12 s, letterboxed, with captions and a synthesized boom, whoosh and chord): the camera comes down from the sky, passes AI HQ and the arcade, skims the islands, flies through the gold arch's portal and lands behind your character.
- **Skipping:** press any key or Skip. Shared `#/p/<slug>` links skip the intro.

**The fountain** (`js/fountain.js`, south of the arch):
- **Structure:** an octagonal stone basin with a turquoise and gold mosaic band, standing on a mosaic rosette. A two-tier pedestal has bowls that spill water curtains, and a rotating gold finial sits on top.
- **Water:**
  - Eight gold spouts on the rim arc jets into the pool, with a splash where each lands, and a centre jet rises from the finial.
  - The pool surface shows ripple rings where the jets and curtains hit, glints and foam at the wall, over a tiled floor with coins.
  - All of the water is shader-driven from one time uniform (no per-frame CPU work).
- **Wishing:** walk up to the rim and press E to throw a wishing coin. It arcs in, plops and sinks, and you get +2 XP.

**Vibe-Cola** (`js/cola.js`): every vending machine (two in the plaza, more inside the market-style HQs) sells a can with E. The can pops into your hand and you drink it with gulp sounds. Then you toss it over your shoulder: it bounces and lies on the ground for 10 seconds, then shrinks away. Each drink gives +3 XP and a 15-second "Vibe rush" that makes you run faster. The can is an original turquoise and gold design.

**The phone** (`js/phone.js`, key P) is a smartphone you hold in your character's hand. Its apps:

| App | What it does |
|---|---|
| Map | a maps-app style map you drag, pinch or scroll to zoom: bridges drawn as roads, coloured pins, a blue "you" dot with a heading cone, a scale bar, search, centre-on-me, and a place card with Go and Profile |
| Islands | searchable directory sorted by votes; opens the profile and takes you there |
| Games | the four arcade games, playable anywhere, with your bests and tickets |
| Quests | level, XP, vibes and every quest |
| Travel | Tribe Center, AI HQ, Vibe Arcade, My room |
| News | live feed and online count |
| Camera | snapshot |
| Settings | sound, day or night, avatar, My room |

Fast travel leaves a boat moored where it is.

**The Vibe Arcade** (`js/arcade.js`, `js/minigames.js`) is a neon hall on the far bank, opposite AI HQ. You reach it by the shuttle pier on the plaza, by boat, or by clicking it on the map. The hall has a checkerboard floor, pulsing neon strips, a big ARCADE sign, a prize counter with staff and a high-score board.

Playable on the cabinets, by keyboard or touch:

| Game | Machine |
|---|---|
| Vibe Dash (runner) | arcade cabinets |
| Snake | arcade cabinets |
| Breakout | pinball tables |
| Pong | air hockey |

Small rewards come from the claw machine, the prize wheel and jackpot, the hoops and the dance machine. Scores turn into tickets and XP, best scores are saved, and there are arcade quests (play a game, score 30 in Vibe Dash, win at air hockey).

**Game feel** (`js/game.js`):
- **Gold "vibes" to collect,** with a sparkle burst and a chime: round the plaza, through the arch, three round every island, one on every bridge and six at AI HQ.
- **XP and levels:** discovering islands, opening profiles, voting, signing guestbooks, taking a boat or the shuttle, visiting AI HQ and building all earn XP.
- **Three active quests** with progress, which chain into the next ones.
- **A "DISCOVERED" title card** the first time you set foot on an island.
- **A rotating minimap.**
- **Wave** with Z.
- **Synthesized sound effects and a gentle pentatonic music loop,** with a Sound toggle.

Progress is saved in `localStorage` (`vt-game`).

**Tribe Center** (`js/plaza.js`), the heart of the archipelago:
- **The arch:** a monumental arch on a stepped dais with a compass mosaic. Its pillars are stone with gold bases and capitals, and the semicircle is built from alternating stone and gold voussoirs. The keystone carries the tribe emblem (three tiles, as on the brief's cover). Banners hang from the pillars and lanterns stand at their feet. A teal-and-gold portal shimmers in the opening, with fireflies drifting up through it.
- **A ring of flags,** one per island in its colour, so the ring grows with the town.
- **North, a directory post** with an arrow pointing at every island. E starts the guided tour.
- **West, a live board** showing the island count, people online, open spots, the newest arrival and the latest news. E opens the search.
- **East, an "Open your island" booth** that leads to the studio.
- **South, the fountain.**
- **Corners and surroundings:** a café, an arcade corner, flower beds, benches, trees in planters, eight lamps joined by string lights that glow at night, and paved paths out to every bridge that lands on the plaza.

**AI HQ, the server campus** (`js/serverhq.js`). It sits on the far bank, diagonally off the plaza, and is kept off the island grid so the town can always grow. The name is one constant, `HQ_NAME`, in `world.html`.
- **The data hall:** a glass front, the name in big letters, and a mast with a blinking beacon you can see from the plaza.
- **Inside:** four rows of racks with blinking LEDs, cable trays, a control desk with monitors and staff, a technician, and a fleet-status wall screen with live numbers. The roof lifts off when you walk in.
- **Outside:** spinning rooftop fans, cooling units, a fenced transformer yard, satellite dishes, and a big screen with the real "connect your agent" steps, including `claude mcp add --transport http vibe-tribe <this origin>/mcp`.
- **Getting there:** a shuttle pier on the plaza beach (E), the return shuttle at the campus dock, or a boat.

**Every HQ is different** (`js/themes.js`). Each HQ gets a theme from its profile icon or category: tech, studio, fitness, library, market, office, creative or workshop. The theme sets:
- **Interior:** the furniture in `furnish.js`, such as racks and dual-monitor desks, a sofa and TV with a camera, mats and dumbbells, rows of bookcases with reading nooks, a coffee bar with café tables and a stall, meeting tables, easels and whiteboards, or workbenches with crates.
- **Floor and walls:** the default floor and wall style, used when the member didn't choose their own.
- **Wall decor:** themed posters and a pulsing neon sign.
- **Lighting:** pendant lamps in the brand colour.

The architecture comes from ten archetypes, and the ten seeded projects each get a different one:

| Archetype | Project | Look |
|---|---|---|
| Glass tower | Hey Quad | helipad |
| Dome | breezedeploy | glass dome and dishes |
| Brick loft | TOMMYYIPXYZ | water tower and skylights |
| Garden | VITAL | roof garden and solar panels |
| Classic | Vestige | columns and pediment |
| Market hall | DollarVibeClub | striped awning and bunting |
| Gallery | CoLateral | sawtooth roof and round window |
| Workshop | YipLabs | corrugated metal and chimneys |
| Cabin | B2G Pomodoro | wooden, gable roof |
| Glass box | NovaFront | roof terrace with parasols |

Later rooms alternate between their theme's two styles.

**Every island has an HQ, and the member's room is its ground floor** (`js/building.js`, `js/furnish.js`):
- **The building:** glass curtain walls with mullions on the front and right, so you can see inside. The back and left walls are solid and take the room's wall style. There is an entrance canopy in the company colour, 2–4 office floors with window bands (the top one set back), an accent stripe, a parapet, rooftop plant units, an antenna with a red light, and the company name in big letters on the roof.
- **Fuller interiors.** `furnish.js` tops up the free floor, typically adding 15–25 objects to the member's own: wall units along the solid walls, desk clusters (desk, monitors or laptop, chair), a lounge by the glass, plants, and a coffee point. It never moves the member's props, and it keeps the doorway and the walk from the door to the mainframe clear. Bare walls get frames, a clock, a shelf, a poster and a chart screen. Up to two staff sit working at the desks.
- **Walking in:** the upper floors lift away and the walls drop to waist height. At the door, E opens the profile.

**Drawn look:**
- Every model is cel-shaded with 3-band toon materials.
- A full-screen ink pass draws outlines where depth or colour changes sharply. The lines "boil" slightly, like hand-drawn animation, and dark areas get light hatching.
- The water uses hand-drawn wave strokes and a paper grain is laid over everything.
- Labels and headings use a handwritten font (Patrick Hand).

**Moving around:** walk across the bridges, or take one of the four moored boats round the river (E near the shore). Two AI boats circle on their own. There are no cars: a stone promenade rings the plaza.

**Live mode (connected to the real Vibe Tribe backend in `~/VibeTribe`).** Run the backend with `PORT=8790 node server/index.js`, then `node tools/serve.mjs` and open http://localhost:8766. The server sends `/api`, `/media`, `/studio`, `/admin`, `/mcp`, `/oauth` and `/.well-known` to the backend on the same origin, so sessions, MCP and links all work. A shared `/p/<slug>` link redirects into the island world with that profile open.

In live mode:

- **Real rooms, drawn in 3D.** Every approved room comes from `/api/world` and becomes an island. `js/specroom.js` builds it from its 8 × 8 spec: floor colour and pattern, left and right walls with their style, neon (pulsing), logo, poster, frame, window, wall-screen, shelf and wall-clock. All 42 prop types are mapped to CC0 models. PNG rooms show their drawing as a cut-out next to the standard kiosk.
- **Real votes.** One vote per member through `/api/rooms/:slug/vote`. The tower change is pushed to every open map over SSE.
- **Full profile.** The profile shows featured work, launch updates and next-door neighbours. Visitors can sign the guestbook and bookmark the room. Sharing offers a copy-link button, a QR code (`/api/qr.svg`), links for X, LinkedIn, WhatsApp and Facebook, and an embed snippet.
- **Live events.** The online count, new islands rising out of the water as they are approved, launch updates in a ticker, and the admin queue count.
- **My room and Admin** open the real `/studio` (MCP, API key, PDF brief, transparent PNG, $10 listing) and `/admin` (approval queue).

Without the backend (served by any static server), the world falls back to demo mode: the ten demo rooms and a simulated flow in `js/flow.js`.

**Exploring (both modes):**
- Search by name, skill, industry or country (`/` or Ctrl K).
- Guided tour (`T`).
- Random island.
- Map snapshot, saved as a PNG.

**How a new room joins** (pages 6 and 9):
1. A member creates a **private draft**. There are three ways in: the My room form (R), agent JSON (the MCP/API route: `window.VibeTribe.submitRoom(json)`, or paste it into the form), or **Download room brief (PDF)** followed by **Upload transparent PNG**.
2. The member pays the **$10 listing**. Payment is simulated.
3. The member submits it to the **Admin queue**. The admin can preview the room on its plot, approve it, or send it back with a note.
4. Once approved, the room **grows out of the ground on an open edge** next to an approved neighbour, and the streets extend around it.
5. Later edits go through the same review. Visitors keep seeing the last approved version.

**Your room is your house.** It has an interior you can walk into. Press B inside to move furniture.

**Votes** (page 16): every 10 net votes raise a room by one tile, and steps are added so you can still walk up. Tommy starts at 9 net votes, so a single upvote makes his studio grow.

**Profiles:** full width, with an `#/p/<id>` share link that opens the map centred on that room with its profile already open.

**Map** (M): hovering a room lifts it and shows its name. Rooms approved in the last 3 days are tagged "NEW". Click a room to travel there.

**Life in the town:** cars you can drive (E), two cars of traffic circling the plaza, people walking around, the C avatar editor with outfit colours, and day and night (the bed). B (Build my room) opens the agent room builder; inside your house it moves the furniture.

**Modules:**
- `js/grid.js`: cells, open edges, and the next cell for a new room.
- `js/rooms.js`: builds a room, its tiles and the grow animation.
- `js/streets.js`: streets and open-plot signs.
- `js/flow.js`: the draft, payment, review and approval flow; the PDF brief; the PNG upload; the JSON API.
- `js/home.js`: your house.
- `js/vehicles.js`: drivable cars.
- `js/avatar.js`: character colours.
- `js/instancer.js`: instanced drawing for the forest.

**Room JSON contract.** This is the same object for MCP, the API and the form. All coordinates are in metres inside the 14 × 14 plot, and +z faces the street:

```json
{ "name": "TOMMYYIPXYZ", "tagline": "…", "about": "…", "owner": "Tommy", "who": "Tommy · Belgium",
  "color": "#e8473f", "style": "house_kk_c", "cta": ["Watch the channel", "https://youtube.com/@TOMMYYIPXYZ"],
  "facts": [["Country", "Belgium"]], "props": [["tv_modern", -3, 2.2, 0, 0, 1.4], ["video_camera", -1, 4.2, 180, 1.2]],
  "png": "data:image/png;base64,… (optional, transparent)" }
```

State is kept in `localStorage` in this client. A backend (the MCP server and the API keys) only needs to store the same records and serve them.

## What's here

```
models/
  manifest.json          50 props: id, room, file, size_m [x, y-up, z], tags, author, license, source
  tribe-center/          tribe_arch (original, gold), arch_stone (KayKit)
  shared/                mainframe (original), computer_large
  colateral/ breezedeploy/ tommyyipxyz/ vital/ dollarvibeclub/
  b2g-pomodoro/ novafront/ hey-quad/ yiplabs/ vestige/
  decor/                 bush, potted_plant
  characters/            visitor_a..d (Kenney mini characters: walk, idle, sit, emote-yes, ... clips)
preview.html             Three.js demo of the square layout from the brief (serve the folder, open it)
tools/                   rebuild pipeline (Blender 5.2)
LICENSES.md
```

**Conventions, so rooms line up (the brief's "one footprint, camera angle and lighting"):**

- **Units:** meters, +Y up, origin at the bottom center of each prop. Heights are realistic, and hero props are slightly oversized so they read on the map.
- **Footprint:** one room is a 4 × 4 m tile. The plaza is 2 × 2 tiles.
- **Camera:** orthographic, 45° yaw and 30° pitch. That gives the brief's "2 px across for 1 px up" floor lines.
- **Light:** a key light from the upper left.
- **Mainframe:** every room puts it in the back-right corner, and it is the click target that opens the profile.

## Two looks from one library

`preview.html` switches between **Ink style** and **Original colors**.

- **Ink** (the default) gives every mesh a dark fill and `EdgesGeometry` outlines in `#F4F1E9`. Hero objects get gold `#F2C06B` outlines, and screens keep their `#72C6BD` glow. The result matches the brief's line-art sketches, and it makes models from five different authors look like one world.
- The **ON AIR** sign in Tommy's studio is a canvas texture that pulses in code. It earns the brief's "motion bonus" without needing an extra model.

## Using it in the game (for the main build)

1. Copy `models/` into the app's static folder, for example `public/models/`.
2. Load `manifest.json`, then `GLTFLoader` each `file`.
   - Clone characters with `SkeletonUtils.clone`. Their native height is about 0.78 m; the preview scales them ×1.4.
3. Expose the catalog to agents through MCP and the API (for example a `list_props` tool that filters by `room` or `tags`). Agents can then furnish a room by sending `[propId, x, z, rotationDeg, y?]` placements inside the 4 × 4 footprint.
   - The `LAYOUT` table in `preview.html` uses exactly that shape.
   - The PNG-upload route can still sit on the same tile as a billboard.
4. Ship `LICENSES.md` with the repo.

## Rebuild / extend

```bash
# 1) original props  ->  _raw/original/*.glb
blender -b --factory-startup --python tools/make_originals.py -- _raw/original
# 2) add an entry to tools/catalog.json (src under _raw/, target height or width in meters)
# 3) normalize everything + write models/manifest.json
blender -b --factory-startup --python tools/curate.py
# 4) visual check -> _shots/contact.png
blender -b --factory-startup --python tools/contact_sheet.py
python -m http.server 8765   # then open http://localhost:8765/preview.html
```

`_downloads/` and `_raw/` hold the full source packs, about 1,000 CC0 models; you only need them to rebuild. Packs included: Kenney Furniture, Space, Survival, Building, Prototype, City (Commercial and Suburban), Mini Characters, Blocky Characters and Mini Arcade, plus KayKit Furniture, City Builder, Space Base, Prototype, Restaurant and Adventurers.

## AI-generated models: what's safe

| Tool | Verdict |
|---|---|
| **Microsoft TRELLIS / TRELLIS.2** (open weights, MIT) | Safest AI option. You can run it on a Hugging Face Space and use the outputs freely. |
| **Meshy** | On the free plan, Meshy's terms say Meshy owns the output, and you only get CC BY 4.0. You can't transfer ownership, so that fails the handover rule. Paid plans give you ownership. |
| **Tripo** | Free tier is CC BY 4.0 and public. Paid tiers give full rights. |
| **Rodin** | No limits on outputs, but free credits barely cover one model. |
| **Tencent Hunyuan3D** | **Avoid.** The license excludes the EU, and Tommy and DollarVibeClub are in Belgium. |
| **Stable Fast 3D / SPAR3D** | Free only under $1M annual revenue, which is risky for a project that will be sold. |

Note: in the EU, purely AI-generated meshes may not be copyrightable at all. Disclose any AI assets in `LICENSES.md`.

**Building style is the owner's choice.** `room.building` in the shared room template (MCP `create_draft`/`update_draft`, the API key route, the studio form and the PDF brief) picks the HQ shell: tower, dome, loft, garden, classic, market, gallery, workshop, cabin or glassbox. Every shell shares the same island footprint, floor grid, camera and light. `auto` or no value picks one from the room's theme (`js/themes.js` `archetypeFor`). The ten demo projects carry their style in the seed data.

**Backpack** (`js/backpack.js`): every character wears a teal backpack with a front pocket, a flap, straps and a gold Vibe Tribe badge. It hangs on the torso bone, so it moves with the walk and run animations. Its contents show in the phone's **Backpack** app (the I key opens it directly). All of it is saved in localStorage (`vt-backpack`).

The app has a wallet and four tabs:
- **Wallet:** coins, arcade tickets and vibes. Coins come from play: 1 per vibe, 5 per island found and 10 per quest. A wish at the fountain costs 1 coin.
- **Items:** plushies you win at the claw machine, prize-counter trades (tickets for a sticker, a keychain or a plush), the prize wheel's Golden ticket, Vibe-Cola ring pulls and the AI HQ pin.
- **Stamps:** one for every island you discover.
- **Badges:** one for every quest you finish.
- **Photos:** your last 8 snapshots. Tap one to download it.

**Laptop** (`js/laptop.js`): every player starts with a laptop in the backpack. Open it with **L** or from the Backpack app. Your character holds it in both hands and stops moving, and the world ignores your keys while you type. The screen runs **VibeOS** with five apps:
- **Vibe Code**, a pretend AI pair-programmer, clearly labelled as a demo. It runs offline and never calls a model.
  - **Building:** it matches your prompt, in English or Spanish, against app templates: timer, to-do list, snake, landing page, tip calculator, quiz, clicker, or a generic app.
  - **Live writing:** it streams a reply, ticks off a short plan, types the code into a highlighted editor, then runs the app in a sandboxed iframe.
  - **Changes:** ask for a colour, dark or light mode, a bigger or smaller size, or a new name.
  - **Ship it** saves the app to Projects and completes the "vibe-code an app" quest. You can also copy or download the HTML.
- **Arcade:** the four minigames.
- **Projects:** reopen what you shipped.
- **Agent:** the real routes for building your room (the MCP URL, the API key route, the PDF and PNG) and a button that opens the builder.
- **Terminal:** a toy terminal with `help`, `whoami`, `ls`, `neofetch`, `deploy`, `mcp` and `clear`.

**Life (role-play)** (`js/activities.js`, `js/places.js`):

Four **needs** (energy, food, hygiene, fun) drift down slowly. They show as small bars under your level, and you get a hint when one runs low. Four **skills** (fitness, music, dance, cleaning) level up with practice.

**Activities** happen at spots: walk up and press E.
- **How they play:** your character takes position and plays the activity's animation. Some hold a prop (dumbbell, microphone, broom, burger, mocktail). Particles (music notes, shower water, sweat, dust, bubbles, zzz) and synthesized music (DJ kick and hi-hat, karaoke melody) go with them.
- **While it runs:** a progress ring fills, and moving stops the activity.
- **What it gives:** each one changes your needs, trains a skill, grants XP and can count for one of five new quests (workout, shower, perform, dance, clean).

**Two new places** sit across the river on the free diagonals. Each has a shuttle pier on the plaza beach and a return pier, and both appear on the map, the minimap and the phone.
- **Vibe Gym & Spa:** a walled building with a glass front and a central door, a turquoise band, high windows, a mirror wall and a roof sign. Like the arcade, its roof lifts away while you are inside. It has two rooms. The gym hall holds the weights rack and lifting mats, two swinging punching bags, two treadmills, jumping-jack mats with a trainer and a water cooler. Through an inner doorway, the tiled spa holds three showers, a hot tub and lockers. The pool sits in the front yard under the entrance arch.
- **Club Vibe:** an open-air club under a neon arch. Dance-floor tiles change colour on the beat under a turning disco ball with light beams. It also has a DJ booth (spinning platters and an equaliser wall), a karaoke stage with a lyrics screen, a bar with stools and a bartender, and dancers.

**Tribe Center** also has snacks at the café, naps on the benches, sweeping, and litter that appears over time. Picking up litter gives a coin.

The phone's **Life** app shows your needs, your skills and where to go for each activity. The four moored boats now sit beside the four shuttle piers.

**Fishing** (`js/activities.js`): fishing spots appear on the Tribe Center beach and on the shore of every project island, each with open water in front. Press E to cast. A rod, a line and a float appear, and the float bobs until something bites. When it dips and a "!" shows, press E in time to reel in; you get a little longer as your fishing skill grows. There are nine catches, from common sardines to a rare golden koi, plus an old boot and a message in a bottle. They go into the backpack and sell there for coins.

**Support a room** (the brief's optional "Support a room" group):
- **Donating:** every profile has a Support section. Pick 5, 10, 25 or 50 coins and add a note.
- **Thank-you:** the owner thanks you, and the thanks is kept in your backpack.
- **Supporter wall:** the profile shows a supporter wall.
- **History:** your donation history is in the Backpack's History tab.
- **Community goal:** the coin jar beside the Tribe Center board pools coins towards it. The board shows a progress bar, and reaching the goal sets off fireworks over the arch before the next goal starts.
- **Limitation:** donations and goals are stored per browser for now. Making them shared through the backend is a natural next step.

**Tribe International** (`js/airport.js`, rectangular islands in `js/islands.js`): a small airport on its own 140 × 50 m island, 185 m east of the plaza. It sits between the plaza bridges, and its grid cells are reserved so no project island is ever placed on it.
- **Airfield:** a marked runway (09/27) with edge lights, a taxiway and an apron with two gates, plus a control tower with a turning radar and a windsock.
- **Planes:** two original liveries, "Vibe Air" and "Tribe Express", fly a 108-second loop. Each comes in from the north and lands heading out to sea, taxis quickly to its gate, boards for 5 seconds, pushes back, takes off over open water, then flies a wide circuit around the whole world at 90 m (a circle 328 m from the plaza) before landing again. Each plane is airborne about two-thirds of the time, and they run half a loop apart, so one is always flying and they never share the runway. You can watch them but not board.
- **The terminal**, which you can walk into, has glass on both sides and a roof that lifts while you are inside. In it:
  - check-in desks with staff and a moving baggage belt (checking in gives a boarding pass for the backpack);
  - a live departures board;
  - gate seats facing the apron ("Watch the planes");
  - a shop (a toy plane or a postcard);
  - a café.
- **Getting there:** by shuttle from the plaza beach or by boat. It appears on the map, the minimap and the phone.

**Project profiles** (`js/projects.js`): every profile has tabs, as in the brief: **Story · Work · Demo · Community · Support**. They cover these optional features from the brief:
- **Play a demo inside the room:** each of the ten projects has a small playable demo in a sandboxed frame, labelled as a demo made for Vibe Tribe: CoLateral's canvas of notes, breezedeploy's chat deploy, TOMMYYIPXYZ's build replay, VITAL's day tracker, DollarVibeClub's square, B2G Pomodoro's timer in painted hills, NovaFront's booking, Hey Quad's AI receptionist, YipLabs' page builder and Vestige's story with read-aloud.
- **Record an audio introduction:** your browser reads the profile aloud, and the owner of a room can record their own 20-second intro. Talking to an owner in the 3D world plays it.
- **Publish project milestones:** a timeline built only from real events (opened on Vibe Tribe, the dated stat, launch updates, tower height, when you followed).
- **Show customer testimonials:** visitors add them. None are invented for the real projects.
- **List availability for work:** from `profile.availability`.
- **Follow a business:** followed projects show up in the phone's News app.
- **Schedule a room meetup / RSVP to an event:** each room has a weekly open hour; RSVP, see a countdown, and get a reminder 15 minutes before.
- **Curate a public collection:** collect rooms and share a `#/c/…` link that anyone can open to see the list and visit each room.

Personal state for these features is stored in this browser.

**Founders** (`js/founders.js`): the buildathon's founders, TOMMYYIPXYZ (Tommy, the host) and YipLabs.be (Hunter), get landmark rooms. They keep the same plot as every other room, as the brief's shared footprint requires. Their buildings have three extra floors (about 22–25 m against at most 14 m elsewhere), with:
- a turning gold crown with gems in the project's colour;
- two pulsing 70 m light beams, visible across the map;
- a "★ HACKATHON FOUNDER" banner on the façade;
- waving gold flags on the plot corners and a plaque with their name and role;
- a ★ in their map label, owner tag and profile.

**Judge console** (`js/judge.js`; press **J**, or use the gold "Judges" button): the brief as a live checklist inside the world.
- **The four required checks** run against the server with read-only requests, so nothing is created or uploaded:
  - **MCP:** OAuth discovery answers 200, and `/mcp` answers 401 with `WWW-Authenticate`.
  - **API key:** the route answers 401 without a key.
  - **PDF:** the brief is behind sign-in, or downloads when you are signed in.
  - **PNG:** the template is served and the upload route exists.

  Each check shows a ✓, with a ready `claude mcp add …` or `curl …` command to copy.
- **What to show (page 20) and every brief point** each have a "Show me" button that takes you there: the arch, map view, a profile, a shared `/p/` link, reopening the profile from the mainframe, the studio, the admin page and so on.
- **The 36 optional features (page 19)** are marked honestly, 28 done and 8 not. Each done feature has a "Show me", and features stored per browser carry a tag saying so.
- **Admins** (judges' accounts) get a welcome hint after signing in, and the title screen mentions J.

**Talking to people** (`js/dialogue.js`): every character carries `userData.npc` (kind, name, role). Walk up and press E to open an RPG-style dialogue: a portrait, typed-out lines, numbered choices (keys 1–9) and a box to ask anything, answered by topic in English or Spanish. 🔈 reads the lines aloud. The character turns to face you, and walkers stop while you talk. Who you can talk to:
- **Project owners:** ask what the project is, try its demo, play their introduction or follow them. Tommy and Hunter, the founders, also explain what makes a winning entry and open the judge console.
- **Room teams.**
- **AI HQ engineers:** how to connect your agent over MCP.
- **The arcade:** the prize counter and a regular player.
- **Vibe Gym:** a trainer who starts workouts.
- **Club Vibe:** a bartender who serves mocktails and fries, and dancers who invite you to dance.
- **Tribe International:** check-in agents and a barista.
- **Visitors:** they give tips and suggest places to go, with a travel button.

Choices that do something start the matching activity or open the matching screen.

**Main menu**: when the world has loaded, the title screen becomes a menu.
- **Signed out:** "Play as guest", "Sign in" and "Create account", plus "How to play" and "For judges".
- **Signed in:** "Signed in as …" with "Play" and "Sign out" (and "Admin" for admins).

The forms post to the backend's real routes (`/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, with a session cookie) and show the server's own error messages in place. After you sign in or create an account, `refreshSession()` reloads `/api/me` and `/api/world` without reloading the page, so your private draft appears and the Build button reads "Build my room". The same menu opens during the game from phone → Settings → Account. In the offline demo, accounts are disabled and the menu says so.

**Live multiplayer** (`js/multiplayer.js`; backend in `server/live.js`):
- **Presence:** every browser sends its position, facing, animation and look a few times a second while moving (`POST /api/presence`), with a heartbeat every 4 s. The server batches everyone out over the live stream as `players` events five times a second, and `leave` drops anyone silent for 10 s.
- **Other people:** they appear with their chosen body and colours, a name tag (their member name, or "Guest abcd"), their current animation and smoothed movement.
- **Chat:** Enter opens it (`POST /api/chat`, one message a second, 140 characters max). Messages float over the speaker's head and land in the chat panel, tagged with the room the speaker is in. Each profile's Community tab shows that room's chat (live room chat).

**Polls** (`js/polls.js`; `/api/polls/:room`, stored in the `polls` and `poll_votes` tables):
- **Tribe poll:** a poll for everyone at the Tribe Center board ("What should the tribe build next?").
- **Room polls:** each room owner runs one from their profile.
- **Voting:** one vote each (members by account, guests by browser), changeable, with results streamed live.

**Ambience** (`js/ambience.js`), all synthesized:
- **Sound:** waves that swell near the water, birds by day and crickets by night, Club Vibe's beat getting louder as you approach, and the planes' rumble.
- **Day and night:** they follow a 15-minute clock shared by everyone, with dusk colours, and the plaza's string lights brighten at night.
- **Tribe FM:** a phone app with three generated stations (lo-fi, synthwave, tropical chill).


**More islands** (`js/park.js`, `js/isles.js`), each with a shuttle pier on the plaza and its own pier back:
- **Vibe Land (west)** is an amusement park with four rides you can get on, all free (E at the gate, E again to get off early):
  - a Ferris wheel whose 12 gondolas stay level;
  - a carousel of bobbing horses;
  - a roller coaster whose train is slow up the lift hill and fast down the drops, and lets you off after one lap;
  - a 30 m drop tower.

  Around the rides are cotton candy and lemonade stalls, a ring toss (2 coins for 3 rings, tickets or a plush), chasing lights and fireworks on some nights. The lights, track ties and supports are instanced meshes.
- **Lighthouse Point (north)** has a striped lighthouse:
  - you can climb it for a walk round the gallery;
  - its beam turns, brighter at night.

  Also on the island: a sea arch, tide pools, a picnic lawn and fishing off the rocks.
- **Palm Cove (south)** is a sandy beach with palms, hammocks, a campfire with log seats, a beach volleyball court, the Coco Shack, loungers and a lifeguard tower.
- **Eight sand islets** sit round the outer river for boats to find.
- **Project islands:** grid cells under or next to all of these never get a project island.
- **New activities:** campfire, volley and view.
- **New quests:** ride 3 rides, visit the three new islands, climb the lighthouse.
- **New NPCs:** Gus (ride operator), Candy and Kai (food), Marlo (lighthouse keeper) and Reef (lifeguard). They take you to rides or start activities.

**Floating in space** (`js/space.js`):
- **The disc:** the whole world sits on a disc of layered red rock that tapers to a point underneath. The far bank ends in a beach at 352 m, and the outer sea runs to the rim at 440 m, where it pours off in eleven waterfall curtains (an animated shader with falling streaks, foam at the lip, fading into space).
- **Around the rim:** broken slabs jut out between the falls, 260 asteroids drift round, four grassy rocks with trees and their own little falls float nearby, and clouds hug the rim.
- **The sky** is a nebula shader dome (violet, magenta and peach towards the sun by day; indigo at night; stars always out) that melts into the fog colour at the horizon. The fog and sky follow the 15-minute day clock.
- **The far bank** has four mountains (two snow-capped) in place of the old distant hills, and walking stops at the outer beach.
- **The title screen** orbits the whole disc from 780 m out, and the opening flight dives in from there; while it runs, distance culling is off and the far plane is 1700 m.
- **The phone map** shows space, the outer sea and the bank ring.

**Lights that really light** (`js/lights.js`):
- **Sources:** every lamp in the world is a light source, about 115 of them. Street lights and floor lamps are found by model. Everything else opts in with `userData.light`: building pendant lamps, the plaza's string lights and arch lanterns, Club Vibe's neon, the lighthouse lamp, the campfire (it flickers) and Vibe Land's arch, wheel, carousel, stalls and drop tower.
- **Real lights:** a fixed pool of 10 PointLights (5 on touch devices) goes to the lit, visible sources nearest you four times a second. The count never changes, so shaders never recompile.
- **Far away:** every source also casts a soft additive glow on the ground under it and a halo round its bulb.
- **Day and night:** everything fades in with dusk and out at dawn.

**Vibe Space Center** (`js/rocket.js`):
- **The site:** a launch pad on the far bank. It has a two-stage rocket with nine engines, grid fins and legs, a crew capsule with a real window (a hole in the hull, a cabin inside, you at the glass), a braced service tower with a crew access arm, lightning masts with floodlights and a crew kiosk.
- **Getting there:** Phone → Travel → Vibe Space Center. The Travel list now shows every place.
- **The flight:** E at the kiosk plays a ~56 s cinematic with 13 camera shots, shake, letterbox, captions, synthesized sound and a Skip button:
  1. countdown;
  2. ignition with smoke billowing out of the flame trench;
  3. liftoff on a real acceleration curve with a gentle gravity turn;
  4. a wide shot of the floating world falling away;
  5. stage separation, with the first stage tumbling back and the second stage lighting;
  6. orbit among a ringed gas giant, a red planet, a blue planet and a moon;
  7. a push-in on your character at the window (hands up, looking all round, "!");
  8. an over-the-shoulder view of the giant through the glass;
  9. "3 HOURS LATER";
  10. re-entry inside a plasma glow with sparks;
  11. three striped parachutes;
  12. splashdown in the outer sea with spray and a foam ring, the waterfalls behind.
- **Coming home:** you are back at Tribe Center in an astronaut suit (helmet with a gold visor, oxygen pack, white-grey clothes). The suit lasts until you reload: it is not saved. Until then it is a backpack item you can take off or put back on.
- **New quest:** "Fly to space".
