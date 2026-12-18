# World 10 browser sample

Date: 2026-12-18

Playwright loaded `w10-l01`, waited through the countdown, switched to Hielo, moved for one second and captured the actual Three.js scene. The screenshot and raw state JSON in `test-results/` are ignored by Git.

| Field | Result |
|---|---:|
| Browser viewport | 1440 x 900 |
| Browser | Headless Chromium 161.0.8219.4 |
| WebGL renderer | ANGLE / Vulkan / SwiftShader (software) |
| Approximate HUD rate during play | 16 FPS in the full suite; 24 FPS in a focused run |
| Test | Countdown, Hielo form, one second of movement, no browser console errors |

The HUD reading is an instantaneous one second counter, not a percentile benchmark. SwiftShader is software rendering and does not represent a conventional PC GPU. The scene review caught oversized bright mountain caps; the procedural peaks were reduced before accepting this view. Removing transmission from the water and ice meshes raised the HUD reading from 5 FPS to 16–24 FPS in this environment.

The required 60 FPS target still needs a hardware GPU run at 1920 x 1080 in a dense level with repeated transformations. The separate headless physics test does not measure rendering.
