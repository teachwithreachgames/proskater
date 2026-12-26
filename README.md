# Pro Skater

A browser skateboarding game built with three.js. Open `index.html` to play, either straight from the folder or from GitHub Pages.

## Two ways to play
- **Career**: create a skater, learn the basics, take a paper route and save for a goal. Chapters 1 and 2 are playable, up to the Warehouse.
- **Free skate**: any level, with or without the 2-minute clock. No money.

### Career, chapter 1: budgeting
Goal: save $60 for a new board ($45) and a contest entry at Delaney ($15).
1. Skate the paper route: $30 base pay, plus $1 for each of 10 papers that lands in a yellow mailbox.
2. Skate the cul-de-sac challenges: $4 each, paid once.
   Side quest: Mr. Tornado, at the second house from the corner, pays you to walk his dog once a week: $3, plus $1 for each heart left (up to $6).
3. Plan the week: pay the $10 phone bill, choose $5, $15 or $25 for snacks and fun, and save the rest.
4. Repeat until the goal is reached, then see a review of where the money went.

### Career, chapter 2: Delaney and the Skate Jam
1. **Level 2, Delaney**: eight challenges at $5 each. The garage door starts shut; grinding the yellow pipe beside it opens the arena.
2. **Level 3, Delaney Skate Jam**: opens after 8 challenges in total, counting Cul-de-sac (6) and Delaney (8) together. One 2-minute run against seven made-up skaters. A bail costs 1,500 points, and standing still for 5 seconds costs 500.
3. 1st pays $60, 2nd $40, 3rd $25, and any of them opens **Level 4, the Warehouse** ($6 a challenge). The first entry was paid in chapter 1. Every retry costs $15 and needs another week of work first.

Money amounts and the number of challenges needed are in `MONEY` in `js/career.js`. Penalties and rival scores are at the top of `js/contest.js`.

### Skate shop
Always open, from the main menu, the weekly screen and the pause menu (not during a paper route or a tournament run). A new board is a deck ($25), trucks ($12) and wheels ($8). The player picks one of four decks, a truck colour and a wheel colour, and sees them on a turning 3D board before paying. Parts are kept for good, so switching between owned parts is free, and the chosen board shows up in every level. After chapter 1, the player can keep working to earn money for more parts. Prices are `MONEY.parts` in `js/career.js`; the choices are the lists at the top of `js/board.js`.

Donny works the counter. His look (`DONNY`) and what he says about each deck (`LIKES`) are at the top of `js/shop.js`.

To add a deck: save the art as `assets/decks/name.jpg` (1280 × 334, lying on its side with the top of the picture to the right), run `node tools/pack-models.js`, and add a line to `DECKS` in `js/board.js`.

There is no game over: a player who spends too much just works more weeks. After three routes a quick shift (base pay only) is offered. All amounts are in `MONEY` at the top of `js/career.js`. Progress is saved in the browser (`proskater.career` in localStorage).

## Levels
- **Cul-de-sac** (Level 1): a residential street in the summer of 2003, with the road plan based on a real Thunder Bay street. Every curb is grindable. The driveways have ramps, a flat bar, a manual pad, a crate ledge and a picnic table, and the circle has a hockey net, plywood ramp, box and rail. Free skate runs ten step-by-step lessons here; skip or replay them from the pause menu. Lessons are the `lessons` list at the bottom of `js/levels/culdesac.js`.
- **Paper route** (career only): the same cul-de-sac without the ramps, plus a loop around the block with 50 houses, cars backing out, a loose dog, a sprinkler and garbage cans. Customers and obstacles change each week.
- **Dusk Yard** (Practice): outdoor concrete park at golden hour.
- **Warehouse** (Level 4): indoor industrial level. It has a loading dock with stairs, a handrail and a bank; a shipping container you reach off two kickers; plywood quarter pipes at both ends; a gas-pipe rail; a wall bank; a pallet manual pad; crates; and a forklift.
- **Delaney** (Level 2): the skatepark behind Delaney Arena in Thunder Bay. The garage door is shut until you grind the yellow pipe beside it, and then you can skate inside. In free skate it stays open on that computer once somebody has opened it there. A hidden tape is behind the rink. Outside: pyramid, kicker onto the grass, hill with a rail, grind box, flat rail and the sloped entrance. Inside: the rink floor with grindable boards all the way around, a 3.5 m vert half pipe, a funbox with a rail, a manual pad, an ice resurfacer to jump, bleachers and benches. Sizes are estimated from photos and stretched about 30%.

Every level has a high score, collecting S‑K‑A‑T‑E, a big combo and one signature rail; some add a pro score, tricks in a certain spot (`goals.air`) or a hidden tape. Best scores are saved separately for each level.

The Cul-de-sac also has a hidden camcorder tape, in a drained pool behind one of the houses. To hide a tape in another level, add `tape:{p:[x,height,z]}` to that level.

Walking the dog (Cul-de-sac): skate up to Mr. Tornado and press grind to talk. Stop at each sniffing spot, then bring the dog home. Pulling hard on the leash or falling costs a heart. It works in free skate too, without pay. The dog's stops and Mr. Tornado's words are at the top of `js/sidequest.js`; which side of the street he lives on is `NPC` in `js/levels/culdesac.js`.

## Create a skater
The creator opens when you start a career, or from the skater button on the main menu. It has three steps:
1. **Body**: male or female, regular or goofy stance, optional name.
2. **Look**: skin, hair, beard (male), hair colour.
3. **Style**: T-shirt, pants and shoe colours.

The skater is saved in the browser (`proskater.skater` in localStorage).

## Controls
| Action | Keyboard | Xbox | PlayStation |
|---|---|---|---|
| Push, brake, turn, spin | Arrows / WASD | Left stick or D-pad | Left stick or D-pad |
| Ollie (hold, release) | Space | A | ✕ |
| Flip trick + direction | J | X | □ |
| Grab | K | B | ○ |
| Grind in the air, manual on the ground | L | Y | △ |
| Pause | Esc | Menu | Options |

In menus: stick or D-pad moves, A/✕ selects, B/○ goes back. In the creator, LB/RB switch steps and the right stick turns the skater.

## How it rides
- Hold push to take strokes; the skater coasts once near top speed. Numbers are in `PUSH` in `js/game.js`.
- Holding ollie tucks: no rolling drag, and speed keeps building.
- Rolling backwards (off a ramp, after a 180) switches the stance, so the skater always leads with the front foot and looks where they're going.
- Popping on the way up a quarter pipe goes straight up instead of onto the deck.

## Files
```
index.html               page markup: HUD, menus, creator, touch controls
css/style.css            all styling
lib/                     three.js r128 and its GLTFLoader (npm: three@0.128.0)
js/core.js               shared helpers, renderer/scene/camera, textures, level registry
js/levels/street-kit.js  shared street pieces: houses, cars, trees, curbs, fences
js/levels/culdesac.js    Cul-de-sac street, lessons
js/levels/route.js       paper route map and the rules of a shift
js/levels/dusk-yard.js   Dusk Yard layout, rails, letters, goals, scenery
js/levels/warehouse.js   Warehouse layout, rails, letters, goals, scenery
js/levels/delaney.js     Delaney park and arena
js/character.js          loads bodies and hair, builds clothes, colour choices, saved skater
js/board.js              the skateboard: decks, truck and wheel colours, building the model
js/skater.js             posing the skater on the board
js/shop.js               skate shop screen
js/levels/shop.js        the shop room
js/creator.js            create-a-skater screens
js/gamepad.js            controller support
js/game.js               physics, tricks, scoring, camera, audio, HUD, menus, input
js/career.js             career mode: story, budget screens, saving
js/contest.js            the Delaney Skate Jam: rivals, penalties, scoreboard
js/sidequest.js          Mr. Tornado and the dog walk
js/models/*.js           the .glb models, packed so the game runs by double-clicking index.html
js/decks/*.js            the deck graphics, packed the same way
assets/*.glb             the original models
tools/pack-models.js     rebuilds js/models and js/decks from assets (run: node tools/pack-models.js)
tools/build-board.js     joins the deck, truck and wheel models into assets/board.glb
js/face.js               the old skater's face texture, not loaded any more
```
The scripts must load in the order listed in `index.html`.

## Adding clothes
Garments are defined in `GARMENTS` in `js/character.js`. Each one is cut from the body's own surface, smoothed and pushed outwards, so it fits both bodies and bends with them. To add one, write its `field` (where the cloth covers) and `puff` (how loose it is), then add a choice for it in `js/creator.js`.

## Adding a level
1. Copy `js/levels/warehouse.js` to a new file in `js/levels/`.
2. Change the `id`, the `H(x,z)` height function, `rails`, `letters`, `goals` and `build()`.
3. Add a `<script>` tag for the new file after the other levels in `index.html`.

The new level appears in the level picker automatically.

Optional level features (see the notes in `js/core.js`): `ceilingAt` for a roof over part of a level, `rough` for grass, `box` for off-centre maps, `innerWalls` for buildings, and a shared `chain` name on rails so a grind carries on around bends.

## Credits
- Characters (men's and women's bodies), hairstyles and beard: "Universal Base Characters" by Quaternius, CC0 1.0 (public domain)
- Animations: "Universal Animation Library" by Quaternius, CC0 1.0 (public domain)
- https://quaternius.com · https://www.patreon.com/quaternius
- Deck graphics: made with Google Gemini
- three.js r128 (MIT licence): https://threejs.org

Clothes, shoes, levels, sounds and all skating poses are made in code.

## Publishing a change
After changing any file, change every `?v=...` in `index.html` to a new value (find and replace). It makes browsers fetch the new files instead of using old saved copies.
