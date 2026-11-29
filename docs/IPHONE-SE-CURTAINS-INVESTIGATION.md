# iPhone SE curtain input investigation

Date: 2026-11-29. Baseline: main at a276cad2730e703887d49bd3d9f609cd29a7a024.
Status: investigation, no runtime change or deployed fix. Physical iPhone reproduction remains outstanding.

## Findings

The curtain itself and the window are not interactive. Only the current window creature/scout image calls `onWindowTap`. The image uses its default rectangular hit area with no touch padding. A suspicious scout tap dispatches `spotted`, and the scene starts the curtain animation. Curtains reopen automatically after about 2.5 seconds; they are not a persistent toggle.

At a 667 × 375 landscape viewport, the 1334 × 750 game scales to 50%. The drone's 120 × 80 artwork at 0.9 size yields a 54 × 36 CSS-pixel target; the surveyor's 90 × 150 artwork yields 40.5 × 67.5. At 667 × 311 (an approximate toolbar allowance), these shrink to 44.8 × 29.9 and 33.6 × 56.0. These values are calculated from source and FIT scaling, not browser measurements. BLINK bobs by 6 world pixels either side of its midpoint and the surveyor moves horizontally by 30 world pixels. Small, moving targets with no padding are a plausible explanation for inconsistent finger taps, especially if the player taps the curtains or nearby window.

## Nearby parent/family events

32 focused automated tests exercise the actual reducer and HUD handlers. The HUD tests use minimal DOM stubs and fake timers; they do not test browser layout, touch routing, or Phaser rendering.

| Event | Effect on a live scout |
| --- | --- |
| Footsteps | Scout retained; HUD tap remains enabled |
| Calm knock | Scout retained; HUD tap remains enabled |
| Family helper visit | Scout retained; HUD tap remains enabled |
| Startled knock, first 1.5 seconds | Scout retained; HUD tap remains enabled |
| Startled visitor dialog open | HUD paused, so scout taps are ignored until the dialog closes; evening time and scout expiry are frozen |

A timer interaction was reproduced at the handler level: if a scout is successfully tapped in the 1.5-second delay after a startled knock, the pending visitor callback still opens its dialog, hides the scout feedback card, and pauses HUD input. The scene's curtain tween is not paused by `openPanel`, so it can finish behind the dialog. This can interrupt visible feedback in a forced overlap. It does not undo a successful spot.

However, the normal Days 1–2 content does **not** schedule a suspicious scout through a knock. The naturally overlapping events are footsteps:

| Day | Scout active interval, game seconds | Family event |
| --- | --- | --- |
| 1 | BLINK 40–49 | Mom footsteps begin 46; knock 58 |
| 1 | Surveyor 84–93 | Dad footsteps begin 88; knock 100 |
| 2 | Surveyor 44–53 | Kit footsteps begin 50; knock 62 |
| 2 | BLINK 78–87 | Dad footsteps begin 88; knock 100, after BLINK leaves |

Intervals assume the scout was not tapped; reading cards and dialogs pause game time. Tests inject a live scout at each visitor's footsteps/knock boundary to check event collisions beyond the normal schedule. None of the reducer collisions loses the scout or prevents the reducer from accepting a matching tap. A 20-second tick while awaiting a visitor answer leaves the scout and its game time unchanged.

## Verification and limits

- Existing day and fair-play tests: 38 passed.
- Added event-collision reducer cases: 24 passed (both days, every scheduled visitor, four event modes).
- Added HUD handler/timer cases: 8 passed (both days, four event modes).
- TypeScript check passed.
- Browser touch tests were attempted but could not run: WebKit initially lacked shared libraries, and after supplying local dependencies its launch did not complete. Chromium could not launch because the execution environment denied its socket operation. These are infrastructure failures, not game test failures or successful device reproductions.

## Recommended implementation

1. Give the current scout a stationary, padded target sized in CSS pixels (at least 44 × 44; preferably larger for young players), including Safari toolbar and resize handling. Keep harmless-versus-suspicious judgment intact.
2. Consider allowing a tap anywhere in the window to inspect its current occupant, or add a clearly labeled window control. Do not make curtains permanently closed without reviewing the game rules.
3. Serialize the delayed visitor panel with pending feedback so a parent arrival cannot interrupt the curtain/spot acknowledgment. Preserve both events and keep the evening clock paused while either awaits input.
4. Add actual WebKit touchscreen coverage for both scout types on Days 1–2: normal view, toolbar-reduced view, footsteps overlap, forced startled-knock overlap, and closing the dialog then tapping the same unexpired scout. Validate on a physical SE before calling the defect fixed.

Tests: `npm test -- tests/curtains-investigation.test.ts tests/curtains-ui-investigation.test.ts`.
