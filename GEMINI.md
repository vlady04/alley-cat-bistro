# Alley Cat Bistro — Project Rules & Invariants

## Architecture
- Modular ES6 JavaScript (`type="module"`) bundled with Vite.
- Instant synchronous startup: NEVER add blocking top-level `await` or external network calls before the title screen renders. Solo mode must work 100% offline.
- 2-Phone Co-op (`src/coop.js`) must remain lazy-loaded only when the user opens the 2P modal.

## Non-Negotiable UI & Input Invariants
- **Full-Screen Split-Zone Gesture Controls:** The ultra-slim top HUD bar (`42px`, `48px` left clearance for mobile preview close buttons) sits above a full-width, full-height kitchen canvas (`#main-stage`, 100% viewport width/height below the HUD). Do NOT re-add a right-side on-screen button rail (`#right-controls`).
  - **Left Half (`#joystick-zone`):** Floating virtual joystick spawned dynamically on touch, with `window`-level `pointerup`/`pointercancel` cleanup so it never sticks.
  - **Right Half (`#gesture-zone`):** Single Tap = `ACT`, Swipe/Slide (`> 28px`) = `DASH`, Double Tap (within `240ms`) = `TOSS`.
  - **Solo Swap Pill:** The Ofelia/Stella swap toggle lives as a compact pill button inside the top HUD bar (hidden during 2P Co-op).
- **Portrait Rotate Prompt:** Require native landscape on mobile/touch viewports. Do NOT use CSS 90° rotation (`.force-landscape`). Show the full-screen `#rotate-overlay` prompt and pause/block input whenever `window.innerHeight > window.innerWidth` on mobile/touch viewports, map pointer coordinates directly through `toLocalCoords()` in `src/input.js`, and keep `tryNativeLandscapeLock()` when entering gameplay/fullscreen if supported.
- **Menu Blocking Prevention:** `#joystick-zone` and `#gesture-zone` must stay `display: none; pointer-events: none` whenever `state !== 'PLAYING'`.

## Art & Gameplay Invariants
- **Playable Chefs (`src/cats.js`):**
  - **Ofelia:** Calico cat (creamy fur, ginger-orange & charcoal patches, emerald eyes, terracotta apron, amber ring).
  - **Stella:** Black cat (charcoal-black fur with cool slate rim-light, golden-amber eyes, teal apron, teal ring).
  - Keep upright chibi proportions (bean/pear torso, bouncy alternating feet, 1:1 round head, pleated toque, `:3` smile). Never alter `src/cats.js` unless explicitly requested.
- **Helper Roomba (`src/roomba.js`):** Auto-busses dirty plates from `DIRTY` to `SINK`, sweeps crumbs (`+$5`), catches tossed raw ingredients mid-air, and supports direct `ACT` (`GRAB`, `PLACE`, `PLATE`, `BOOP` for 5s Turbo Mode) plus soft bump/dash nudges.

## Editing Protocol
- Make targeted, single-file diffs whenever possible. Do not rewrite unrelated modules.
