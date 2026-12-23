# sujay-game

**Sujay S G — Beyond the Code**

[Play the portfolio](https://sujay-game.vercel.app) · [Import into Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fsujaykarumbar%2Fsujay-game)

Aurelia is a static Three.js portfolio. The character starts in Central Park. Six buildings lead to walkable interiors, with a brief fade at each entrance.

## Optional missions

Choose **Missions** or press **J**. Select any card to jump to its starting location. During a challenge, the mission banner or J opens the board. Choose Resume, End mission or Free roam. Navigating to a different building ends the current challenge. All six rooms and the portfolio navigation remain accessible without earning XP.

| Mission | How to play | First completion |
| --- | --- | --- |
| Fountain Rush | Cross nine gold gates around the fountain. The clock starts on movement and counts game time. Gold takes 25 seconds or less, silver takes up to 40 seconds. | 150 XP |
| CampusFind | Look for a mint screen with a lightning bolt, then take the laptop to the drop box outside Cinema Café. | 200 XP |
| Client Match | Read three sample briefs and choose the corresponding WebMorph sites with a tap or keys 1–3. | 150 XP |
| Signal Sync | Follow the flashing pads with a tap or keys 1–4. Use Show pattern to watch again. | 200 XP |

Use Run on the outdoor mission banner for help reaching the next checkpoint or laptop. Optional sound cues are off by default. Replays can improve your best time. Completed missions, the best lap and preferences are saved in this browser on this domain when local storage is available. Collect 700 XP to unlock the gold trail, then toggle it from the board.

## Run locally

Clone this repository or extract the source ZIP. In the project directory run

    cd website

    python -m http.server 8000

On Windows you can use `py -m http.server 8000`. Visit http://localhost:8000/ in your browser. Serve the files over HTTP to allow textures and the city frame to share the same origin. No build step, npm install, API keys or database are needed.

## Publish

1. Import the `sujaykarumbar/sujay-game` GitHub repository into Vercel.
2. Keep the project root at `./`. The included `vercel.json` selects Other and publishes only `website/`. Leave the build and install commands unset.
3. Choose Deploy and open the production URL. To test the model, press V, then start walking with W.

The production branch is `main`. This site needs no tokens or environment variables. Other static hosts can serve the contents of the `website` directory directly. Keep its filenames and folder structure intact.

## Controls

- Press V or choose Character to see the face. Drag to rotate. Press V again or start walking to return.
- Walk with WASD or the arrow keys. Hold Shift to run.
- Drag to look around, scroll to zoom and press C to center the camera.
- Press M to select a room and run there. Movement cancels guidance.
- Use E at a doorway to enter or near a museum exhibit to inspect it. Escape closes a panel or returns to the city from a room.
- On touchscreens use the joystick, Run button, drag gestures and on-screen prompts.
- Select the clock to access the city settings and overview.

## Source guide

- index.html, style.css and portfolio.js contain the navigation and portfolio entries.
- city.html contains the city, surroundings, lighting, vehicles and room geometry.
- world.js defines the collision shapes, navigation and six room entrances.
- character.js models and animates Sujay. play.js manages the camera, movement and interactions.
- game.css styles the controls. cpu.js supplies a simplified fallback for devices without WebGL.
- assets contains the local artwork and textures. three.min.js is bundled with THREE-LICENSE.txt.

The best rendering quality requires browser hardware acceleration. Visited rooms are stored locally on the visitor's device.

## Gallery edition

All six rooms have interactive boards. Select a board or turn toward it and press E to inspect it. Choose the button at the upper right of a room to open the full room panel. Use the header to browse sections without walking.

Edit catalog.js to change descriptions, artwork, technologies, external links and GitHub repository names. The same records supply the cards and displays. displays.js sets the positions, labels and sizes of the 3D boards. gallery.css contains the responsive detail panel styles. The portfolio and agency links are separate entries in the directory.

The agency cover photos and logo come from the corresponding public sujaykarumbar repositories. The Manoj Driving School cover is an original SVG. The six personal project covers are illustrations.

The mission rules are in `website/quests.js`. The board, puzzles and rewards live in `website/missions.js`. `website/mission-art.js` builds the gates, laptops, drop box and trail in Three.js.

## Local checks

Run `node ../checks/test-missions.cjs` from the website folder to check gate access, all possible laptop locations, randomized client requests and memory sequences, retries and saved rewards.

With Node.js 18 or later, run `node ../checks/verify.cjs` from the website folder. No installation is required. It checks the exterior paths, display selections, panel data, image paths and finite character transforms. The checks use simplified geometry for the atrium trees. They do not simulate the graphics driver or external sites.


## Editing Sujay

The website includes the finished, fully clothed character in assets/Sujay.glb. It contains a 28-joint skeleton and four looped actions. Idle uses a breathing cycle. Walk, run and sprint are retargeted from human motion recordings. The game blends these actions by distance and speed. The clips are in place because play.js moves the character through the world. Open assets/AVATAR-CREDITS.txt for source and licence details.

The separate editing folder contains the packed Blender project. Open it in Blender 4.3 or later. Select the armature and open Dope Sheet, then Action Editor. Choose idle_Sujay, walk_Sujay, run_Sujay or sprint_Sujay. Set the timeline to the selected action range to preview the loop. Use the original GLB directly in web projects. If you re-export an edited character, keep the animation names idle, walk, run and sprint, an identity bind transform, forward along +Z and the soles at ground level. Preserve the skin and texture data.

For the model test, run `node ../checks/test-rig.cjs` from the website folder. It uses the bundled loader, stubs only image decoding and checks the real geometry, clips and joint transforms. The software renderer is a compatibility option. Use a hardware-accelerated browser for the smoothest results.

The face texture uses the supplied front portrait. The profile, ears, back of the head and body proportions are an approximation. No face tracking or external avatar service runs on the site.
