# sujay-game

**Sujay S G — Beyond the Code**

[Play the portfolio](https://sujay-game.vercel.app) · [Storm Coast Racer](https://sujay-game.vercel.app/?game=racer) · [Watch the cinematic](https://sujay-game.vercel.app/?cinema=1) · [Import into Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fsujaykarumbar%2Fsujay-game)

Aurelia is a Three.js portfolio with a static solo game and an optional multiplayer server. The character starts in Central Park. Six buildings lead to walkable interiors, with a brief fade at each entrance.

## Fullscreen play and Storm Coast Racer

The game fills the window from the start. On a phone held upright it rotates the playfield, touch controls and camera together. The first gameplay gesture requests native fullscreen and a landscape orientation lock. A browser can decline either request. Use the corners icon to toggle fullscreen. An installed app can also use the fullscreen and landscape preferences in `website/game.webmanifest`.

Choose **Race** (the checkered flag), select a mission, route and weather, then press **Start engine**. Use the on-screen driving controls or WASD / arrows and Space for nitro. **← City** exits the race and restores the current city session. The city simulation pauses while the race is active. Opening the [race directly](https://sujay-game.vercel.app/?game=racer) defers city loading until you return.

`website/storm-coast.html` is the byte-for-byte browser build from `assets/index.html` inside StormCoastRacer-source.zip. Only that web asset is distributed here. Its Android wrapper and signing files are excluded. The original build runs directly on WebGL. On devices without WebGL, the game launcher supplies an external software renderer for simpler lighting and scenery. Use the portfolio link above for this compatibility mode.

For slower hardware, open **Phone → City** and switch the graphics setting to **Performance**. Adaptive quality caps the pixel count and follows sustained changes in frame time. The CPU renderer uses a separate motion resolution. Actual frame rates depend on hardware, scene and browser.

## Cinematic

Choose **Cinematic** while on foot outdoors. Eight real-time shots follow Sujay from the waterfront to a drive across the suspension bridge and a motorcycle ride through the city at sunset. The normal game link starts in free roam. The dedicated cinematic link plays the sequence once and returns to the game. On slower devices the playback can take longer than the nominal 42 seconds.

Move the pointer or tap to reveal the controls. Press **Space** to pause, use **← / →** to change shots and **Esc** to return to your original position and time of day. The camera sequence uses the same city, character rig, vehicle models and mount animation as free roam. It runs locally without streaming video.

The scene is authored in `website/district.js` and `website/city.html`. Edit the camera rails in `website/cinema.js` and the shared animation in `website/character.js` and `website/streets.js`. The six marked portfolio buildings have walkable interiors. Other storefronts and the distant skyline are scenery.

Run `npm ci` and `npm test` from the repository root for the full test suite. The cinematic checks sample camera clearance, sight lines past the monorail, playback controls and restoration. The rig tests measure foot sliding on the supplied character. Use hardware acceleration for the best results. The software fallback simplifies lighting and lowers the rendering resolution in motion.

## Free-roam driving

Choose **Drive car** or **Ride bike** near the top left of the screen. Sujay walks to the nearest accessible vehicle and gets in. Four sports cars and four motorcycles are parked around the city. The radar shows orange dots for cars and mint dots for motorcycles.

- Press **F** near a vehicle or tap its prompt. A passing car or taxi can also be flagged down where there is space. It switches to the detailed coupe model in the same paint colour.
- Use **W / S** to accelerate, brake and reverse. Steer with **A / D**. Arrow keys also work. Hold **Space** for the handbrake.
- Drag to look around, use **Rear view** to look behind and press **C** to centre the camera.
- Hold the left or right arrow to steer a motorcycle. For cars, turn the steering wheel or slide its center sideways. Release to center it. Hold Gas or Brake with another finger.
- Press **F** or select **Exit car** or **Dismount** to brake and step out. Leave space by at least one side. Your vehicle stays parked until the page reloads.

You can drive between all six buildings and across the bridges. Get out to walk inside or start a mission.

## City expansion

Press **P** or select **Phone** to open the game phone. It includes a GPS map, garage, missions, online racing, photo export, outfits, rewards, city settings, recruiter tour, SafeDrive lab, résumé and contact links. The résumé summarizes this portfolio and supports printing. WhatsApp opens a share link.

- Choose a route on the map. Walk automatically on foot or drive using the route on the radar. Stop near an S marker to refuel and repair.
- Choose a coupe, crossover, electric GT, roadster or superbike and a paint finish in Garage. These use variations of two underlying vehicle models. Press **V** in a vehicle to switch between cockpit and chase views. Hold Shift while moving for a bike wheelie or car drift.
- Set time, rain, storms and graphics quality under City. The normal cycle takes 16 minutes. WebGL provides the full sky, wet materials, light pools and tyre effects. The CPU fallback uses simpler rendering.
- Use **E** at a park bench to sit, then move or press E to stand. Jump while running to vault a low bench.
- Open **Quick tour** to view five short sections without navigating the world. Try the adjustable SafeDrive game scoring formula in Data lab.

Select **Phone → Missions** for 11 additional challenges. The seven classic missions retain their own saves, XP and trails. Completing three city challenges unlocks a gold badge on the instrument panel.

| City challenge | Objective |
| --- | --- |
| Midnight Racer | Clear five gates on South Bridge in 17 seconds. |
| SafeDrive AI | Navigate three stops with a safety score of at least 60. |
| Stunt Master | Accelerate east up the bridge ramp and land a two-metre jump. |
| Drone Rescue | Follow radar beacons with WASD, arrows or the joystick. |
| Skyfall | Take the lift, explore the tower deck and press Space or Jump. Steer to the gold landing ring. |
| Secret Island | Swim to the island relic and return to the dock. |
| Code Hunter | Collect four tokens around the fountain. |
| Lost in the City | Follow the clues to three buildings. Tap the objective for guidance. |
| WebMorph CEO | Choose features and a launch plan for three studio clients. |
| The Interview | Answer questions about data science, sensors and databases. |
| Bridge League | Join the multiplayer starting grid and sprint across the bridge. |

## Online play

Choose **Phone → Online → Join public city** on two devices. One driver calls a race. The other joins before the countdown ends. Hold W or Gas on the grid. A Node WebSocket function at `/api/city` checks the start and five sectors and times the finish. Guests are non-colliding, with temporary driver IDs. The client sends preset gestures, game positions, speed, direction, cosmetic indices and race participation while connected. Leave the lobby to disconnect.

Presence and scores are temporary. A regional runtime cache shares snapshots between server instances when available. Different instances may show delayed or partial results. A function restart or reconnect can change the temporary ID. The server limits a session to 16 sockets and the client draws up to five remote models of each type. Leaderboards are for casual play. No accounts, permanent score storage or third-party multiplayer credentials are required.

## Classic missions

Choose **Missions** or press **J**. Select any card to jump to its starting location. During a challenge, the mission banner or J opens the board. Choose Resume, End mission or Free roam. Navigating to a different building ends the current challenge. All six rooms and the portfolio navigation remain accessible without earning XP.

| Mission | How to play | First completion |
| --- | --- | --- |
| SafeDrive Sprint | Drive across South Bridge. Use A/D to steer, W to speed up and S to brake. Pass five of seven gates. | 250 XP |
| Drone Rush | Fly over the river with A/D to steer and W/S to climb and descend. Pass five of seven rings. | 250 XP |
| Vault Run | Find the green USB in each of the six galleries. Approach it to collect it and move to the next room. | 300 XP |
| Fountain Rush | Cross nine gold gates around the fountain. The clock starts on movement and counts game time. Gold takes 25 seconds or less, silver takes up to 40 seconds. | 150 XP |
| CampusFind | Look for a mint screen with a lightning bolt, then take the laptop to the drop box outside Cinema Café. | 200 XP |
| Client Match | Read three sample briefs and choose the corresponding WebMorph sites with a tap or keys 1–3. | 150 XP |
| Signal Sync | Follow the flashing pads with a tap or keys 1–4. Use Show pattern to watch again. | 200 XP |

In vehicle missions, move to start and release the controls to cruise. Arrow keys work in both courses. SafeDrive Sprint uses the wheel and pedals. Drone Rush keeps the flight stick. Align or Space guides you through the next checkpoint for a two-second penalty. Taking manual control cancels that assist. Press J or Escape to pause. These checkpoint courses follow fixed routes. In free roam you choose your route.

Use Run on the outdoor mission banner for help reaching the next checkpoint or laptop. In Vault Run, Find guides the character to the drive. If an obstacle blocks the path, guidance starts again at the room entrance. Optional sound cues are off by default. Replays can improve your best time. Completed missions, the best lap and preferences are saved in this browser on this domain when local storage is available. Finish any four missions for the gold trail. Finish all seven for the prism trail and 1,500 XP. Toggle the trail from the board. Older four-mission saves still work.

## Run locally

Clone this repository or extract the source ZIP. In the project directory run

    npm ci
    npm test
    npm run dev

Use Node 22 or newer and visit http://localhost:4173/ for solo and multiplayer. For a static solo preview only, run `python -m http.server 8000 --directory website` and open http://localhost:8000/.

## Publish

1. Import the `sujaykarumbar/sujay-game` GitHub repository into Vercel.
2. Keep the project root at `./`. The included `vercel.json` selects Other, serves `website/` and keeps the Node function in `api/`. Use automatic dependency installation and Fluid compute.
3. Choose Deploy and open the production URL. To test the model, press V, then start walking with W.

The production branch is `main`. This site needs no tokens or environment variables. Other static hosts can serve the contents of the `website` directory for solo play only. Keep its filenames and folder structure intact.

## Controls

- Press V or choose Character to see the face. Drag to rotate. Press V again or start walking to return.
- Walk with WASD or the arrow keys. Hold Shift to run and press Space while moving to jump. On touchscreens, tap Run and keep one thumb on the movement stick while tapping Jump with another finger.
- Drag to look around, scroll to zoom and press C to center the camera.
- Press M to select a room and run there. Movement cancels guidance.
- Use E at a doorway to enter or near a museum exhibit to inspect it. Escape closes a panel or returns to the city from a room.
- On touchscreens use the joystick, Run button, drag gestures and on-screen prompts.
- Select the clock to access the city settings and overview.

## Source guide

- index.html, style.css and portfolio.js contain the navigation and portfolio entries.
- city.html contains the city, surroundings, lighting, vehicles and room geometry.
- surfaces.js creates shared road, paving and building materials and batches the distant skyline. landscape.js creates the layered canopy geometry.
- launcher.js and screen.css handle landscape, fullscreen and switching games. racer-display.js connects the race to the software renderer when hardware rendering is unavailable.
- Run `npm test` for the game and integration checks, including a byte integrity check on the racer, geometry validation and mobile display budgets.
- world.js defines the collision shapes, navigation and six room entrances.
- character.js models and animates Sujay. play.js manages the camera, movement and interactions.
- streets.js handles free-roam driving and vehicle access. rides.js builds the vehicles and streets.css styles the driving controls.
- game.css styles the controls. cpu.js supplies a simplified fallback for devices without WebGL.
- assets contains the local artwork and textures. three.min.js is bundled with THREE-LICENSE.txt.

The best rendering quality requires browser hardware acceleration. Visited rooms are stored locally on the visitor's device.

## Gallery edition

All six rooms have interactive boards. Select a board or turn toward it and press E to inspect it. Choose the button at the upper right of a room to open the full room panel. Use the header to browse sections without walking.

Edit catalog.js to change descriptions, artwork, technologies, external links and GitHub repository names. The same records supply the cards and displays. displays.js sets the positions, labels and sizes of the 3D boards. gallery.css contains the responsive detail panel styles. The portfolio and agency links are separate entries in the directory.

The agency cover photos and logo come from the corresponding public sujaykarumbar repositories. The Manoj Driving School cover is an original SVG. The six personal project covers are illustrations.

The mission rules are in `website/quests.js`. The board, puzzles and rewards live in `website/missions.js`. `website/mission-art.js` builds the gates, laptops, drives, drop box and trails in Three.js. `website/rides.js` builds the coupe, drone and checkpoint courses and positions the follow camera.

## Local checks

Run `node ../checks/test-expansion.cjs` from the website folder to check both courses, assistance, missed gates, all twelve possible USB positions and progress migration.

Run `node ../checks/test-missions.cjs` from the website folder to check gate access, all possible laptop locations, randomized client requests and memory sequences, retries and saved rewards.

With Node.js 18 or later, run `node ../checks/verify.cjs` from the website folder. No installation is required. It checks the exterior paths, display selections, panel data, image paths and finite character transforms. The checks use simplified geometry for the atrium trees. They do not simulate the graphics driver or external sites.


## Editing Sujay

The website includes the finished, fully clothed character in assets/Sujay.glb. It contains a 28-joint skeleton and four looped actions. Idle uses a breathing cycle. Walk, run and sprint are retargeted from human motion recordings. The game blends these actions by distance and speed. A procedural layer adds turn anticipation, acceleration lean, jump takeoff, airborne knee tuck and landing compression. The ground shadow follows the joints in daylight. Reduced motion settings limit camera bounce and speed zoom. The clips are in place because play.js moves the character through the world. Open assets/AVATAR-CREDITS.txt for source and licence details.

The separate editing folder contains the packed Blender project. Open it in Blender 4.3 or later. Select the armature and open Dope Sheet, then Action Editor. Choose idle_Sujay, walk_Sujay, run_Sujay or sprint_Sujay. Set the timeline to the selected action range to preview the loop. Use the original GLB directly in web projects. If you re-export an edited character, keep the animation names idle, walk, run and sprint, an identity bind transform, forward along +Z and the soles at ground level. Preserve the skin and texture data.

For the model test, run `node ../checks/test-rig.cjs` from the website folder. It uses the bundled loader, stubs only image decoding and checks the real geometry, clips and joint transforms. The software renderer is a compatibility option. Use a hardware-accelerated browser for the smoothest results.

The face texture uses the supplied front portrait. The profile, ears, back of the head and body proportions are an approximation. No face tracking or external avatar service runs on the site.
