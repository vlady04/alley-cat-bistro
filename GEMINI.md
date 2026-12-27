# Alley Cat Bistro — Project Rules & Invariants

## Architecture
- Modular ES6 JavaScript (`type="module"`) bundled with Vite.
- Instant synchronous startup: NEVER add blocking top-level `await` or external network calls before the title screen renders. Solo mode must work 100% offline.
- 2-Phone Co-op (`src/coop.js`) must remain lazy-loaded only when the user opens the 2P modal.

## Non-Negotiable UI & Input Invariants
- **Zero-Overlap Layout:** The top HUD bar (`42px`, `48px` left clearance for mobile preview close buttons), center kitchen canvas (`#main-stage`), and right-hand action rail (`#right-controls`) sit in separate flex containers. Action buttons (**ACT, TOSS, DASH, SWAP**) must NEVER float over kitchen counters.
- **Portrait Rotate Prompt:** Require native landscape on mobile/touch viewports. Do NOT use CSS 90° rotation (`.force-landscape`). Show the full-screen `#rotate-overlay` prompt and pause/block input whenever `window.innerHeight > window.innerWidth` on mobile/touch viewports, map pointer coordinates directly through `toLocalCoords()` in `src/input.js`, and keep `tryNativeLandscapeLock()` when entering gameplay/fullscreen if supported.
- **Floating Left Joystick:** Spawns dynamically wherever the player touches on the left half of the screen, with `window`-level `pointerup`/`pointercancel` cleanup so it never sticks.
- **Menu Blocking Prevention:** `#controls-layer` must stay `display: none; pointer-events: none` whenever `state !== 'PLAYING'`.

## Art & Gameplay Invariants
- **Playable Chefs (`src/cats.js`):**
  - **Ofelia:** Calico cat (creamy fur, ginger-orange & charcoal patches, emerald eyes, terracotta apron, amber ring).
  - **Stella:** Black cat (charcoal-black fur with cool slate rim-light, golden-amber eyes, teal apron, teal ring).
  - Keep upright chibi proportions (bean/pear torso, bouncy alternating feet, 1:1 round head, pleated toque, `:3` smile). Never alter `src/cats.js` unless explicitly requested.
- **Helper Roomba (`src/roomba.js`):** Auto-busses dirty plates from `DIRTY` to `SINK`, sweeps crumbs (`+$5`), catches tossed raw ingredients mid-air, and supports direct `ACT` (`GRAB`, `PLACE`, `PLATE`, `BOOP` for 5s Turbo Mode) plus soft bump/dash nudges.

## Editing Protocol
- Make targeted, single-file diffs whenever possible. Do not rewrite unrelated modules.
