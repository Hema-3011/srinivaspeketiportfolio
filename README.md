# Cinematic Portfolio Hero

A fullscreen, sticky video hero for a Next.js App Router portfolio: talking-head
video foreground, blurred ambient duplicate, a Three.js floating bokeh layer,
cinematic gradient overlays, glassmorphism transport controls, and a GSAP
entrance sequence.

## 1. Install dependencies

```bash
npm install three gsap
```

Next.js, React, and `next/font` are assumed to already be part of your app
(App Router project created with `create-next-app`).

## 2. File layout

```
components/
  VideoIntro.jsx           # main hero component (video, controls, GSAP)
  CinematicLayer.jsx        # Three.js bokeh/particle canvas
  VideoIntro.module.css     # all hero styling (CSS Modules)
app/
  page.js                  # example usage + font wiring
public/
  videos/
    hero-talking-head.mp4  # your uploaded video, already placed here
```

Copy `components/` into your project's `components/` folder, and merge
`app/page.js` into your existing home page (or use it as-is for a fresh
project). The video is already at `public/videos/hero-talking-head.mp4` —
if your project's `public/` folder differs, just move that file to yours
and keep the path in `VideoIntro.jsx`'s `VIDEO_SRC` constant in sync.

## 3. How the pieces fit together

- **`VideoIntro.jsx`** renders two `<video>` elements from the *same* source:
  one blurred/oversized as an ambient background layer, one sharp as the
  foreground subject. It also mounts `CinematicLayer` (dynamically, with
  `ssr: false`, since Three.js needs `window`) and runs a GSAP timeline that
  staggers the tagline → name → subtitle → scroll indicator once the video
  reports `canplaythrough`.
- **The "rack focus" load moment** is intentionally done in CSS, not GSAP:
  the foreground video starts at `blur(18px) scale(1.06)` and transitions to
  sharp/`scale(1)` when the `.loaded` class lands on the section. This reads
  like a camera finding focus on the subject, tying the motion language back
  to the video itself.
- **`CinematicLayer.jsx`** creates ~90 large, soft, additively-blended points
  in warm orange / amber / warm white (plus a touch of monitor-blue), drifting
  on offset sine waves, with the camera gently parallaxing toward the mouse.
  It disposes all Three.js resources on unmount and pauses its render loop
  when the tab is hidden.
- **Autoplay policy**: browsers require video to start muted to autoplay.
  Both videos mount `muted`; the foreground video's mute state is then
  controlled by the user via the speaker button. The "Tap for sound" badge
  auto-hides after ~5 seconds or as soon as the user interacts with sound.

## 4. Customizing

- Swap the copy in `app/page.js` (`name`, `tagline`, `subtitle`,
  `nextSectionId`) — all content lives in props, nothing is hardcoded in the
  component.
- Palette and type tokens are declared at the top of
  `VideoIntro.module.css` as CSS custom properties (`--ember`, `--monitor`,
  `--warmwhite`, etc.) — change them there to retheme everything at once.
- Fonts: the example wires up **Fraunces** (the huge stacked name) and
  **Space Grotesk** (tagline / UI chrome) via `next/font/google`. Swap for
  your own faces by changing the `next/font/google` imports in `page.js` and
  the `font-family` declarations in the CSS module.

## 5. Accessibility & performance notes already baked in

- `prefers-reduced-motion` disables the entrance animation, scroll pulse,
  and hint-badge pulse.
- All buttons have `aria-label`s and visible focus rings.
- The Three.js loop skips work when `document.visibilityState !== 'visible'`.
- Particle count is intentionally small (90) but large/soft, which reads as
  more "cinematic" than many tiny sharp points, and is cheaper to animate.
