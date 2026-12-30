# Sitcom Multiverse 3D — Stage 99

An interactive **Next.js 15 + TypeScript + Three.js + Blender 5.3** 3D soundstage experience where you walk straight through iconic television sitcom sets, explore upstairs in a **full-footprint Floor 2 Memorabilia Museum**, inspect real cast photography and Blender-sculpted props, and listen to each show's theme song from the interactive Jukebox.

---

## Featured Soundstages

| Stage | Show & Locations | Highlights |
| --- | --- | --- |
| **Stage 99 (2 Floors)** | Soundstage Lobby & **Full-Floor Memorabilia Museum** | 7 walk-in portal cabins on Floor 1, grand oak & brass staircase to a full `30m × 20m` Floor 2 museum hall with **7 glass-vitrine exhibits**, **14 cast & set photographs**, curator lecterns, and a **Jukebox** that auto-plays each show's theme by corner. |
| **Stage 25** | **The Big Bang Theory** — 4th-Floor Hall, Apt 4A & Apt 4B | Broken elevator with spark effect, Penny's Apt 4B (turquoise sofa, brick peninsula, seafoam bedroom, paper lanterns, en-suite bathroom), widened Apt 4A (3D HDTV + consoles, Sheldon's & Leonard's living-room desks, raised bay window w/ iMac, green PC, card-catalog chest, telescope, DC hero lineup, straight-ahead frosted-glass bathroom door w/ Periodic Table shower curtain, Sheldon & Leonard bedrooms). |
| **Stage 2** | **The Office** — Dunder Mifflin Scranton (Suite 200) | Pam's curved oak & sage-green reception desk (unobstructed walkway into Michael's office), Michael's corner glass office + Office Hoops, Conference Room oval table & bouncing DVD logo TV, face-to-face Jim & Dwight desks, Stapler in Jell-O, SW Accounting nook & Kevin's Chili, Break Room vending machines, Kitchen, and Annex. |
| **Stage 24** | **Friends** — Apt #20, Central Perk & Joey's Hallway | Iconic purple door & yellow peephole frame, living room, kitchen, and Central Perk coffeehouse. |
| **Loft 4D** | **New Girl** — 837 Traction Ave, LA | Industrial brick loft, sage-green door, Jess/Nick/Schmidt/Winston rooms, bathroom, Douchebag Jar, and Ferguson. |
| **99th Precinct** | **Brooklyn Nine-Nine** — 2 Floors & Holding Jail | Detective bullpen, Captain Holt's office, interrogation rooms, evidence lockup, Halloween Heist Crown, and interactive holding cells. |
| **West 81st St** | **How I Met Your Mother** — 3-Door NYC Foyer | Separate doors to MacLaren's Pub, Ted's Apartment 4C (with rooftop), and Barney's Fortress. |
| **Boardwalk** | **Psych** — Santa Barbara Detective Agency | Green neon storefront window, Shawn & Gus desks, Santa Barbara pier view, and hidden Golden Pineapple. |

---

## Tech Stack

- **Framework:** Next.js 15 (`App Router`), React 19, TypeScript 5
- **3D Engine:** Three.js (WebGL2, `ACESFilmicToneMapping`, baked static shadows, `compileAsync` shader warm-up behind room loaders, `polygonOffset` anti-z-fighting, solid closed & open door colliders)
- **3D Assets:** 43 custom **Blender 5.3.1** `.glb` hero models (`public/models/`)
- **Audio & Photography:** Local studio theme tracks (`public/audio/themes/`) with crossfading HTML5 `<audio>` playback and auto-corner detection on Floor 2, plus 14 verified cast & set photographs (`public/memorabilia/`) framed with aspect-ratio-safe museum matting

---

## Getting Started

```bash
# Install dependencies (pnpm recommended)
pnpm install

# Start the development server (automatically picks the next free port)
pnpm run dev

# Type-check & production build
npx tsc --noEmit
pnpm run build
```

Open the printed `http://127.0.0.1:<port>` URL in a modern WebGL2 browser.

---

## Controls

- **Move:** `W` `A` `S` `D` or Arrow keys (`Shift` to sprint, `C` to crouch, `Space` to jump)
- **Look:** Click canvas for pointer lock, or click-and-drag mouse
- **Interact / Open Doors / Inspect:** `E`
- **Stage Map / Teleport:** `M`
- **Auto-Tour Camera:** Tour button inside the HUD
- **Theme Jukebox:** Automatically switches by exhibit corner on Floor 2, or pick/stop tracks manually from the playlist panel

---

## Media Attribution & Notes

- Cast & set photographs in `public/memorabilia/` are sourced from Wikimedia Commons / Wikipedia (`manifest.json` lists titles, dimensions, artists, and licenses).
- Sitcom theme tracks in `public/audio/themes/` are fetched via `scripts/fetch-memorabilia-media.mjs` for local interactive demonstration; trademarks, characters, and recordings belong to their respective copyright holders.
- Blender source generators live in `blender/` (including `blender/generate_museum_props.py` for the Floor 2 vitrines and show relics).
