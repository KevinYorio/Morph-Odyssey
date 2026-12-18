# World 1 browser sample

Date: 2026-12-18

This is a short render sample from the Playwright browser test. It checks the real Three.js scene after loading `w01-l01` and switching to Spring, with Morphling idle. The generated raw sample is `test-results/world01-browser-performance.json` (ignored by Git).

| Field | Result |
|---|---:|
| Browser viewport | 1440 x 900 |
| Sample duration | 4 s |
| Frames | 75 |
| Average rate | 18.75 FPS |
| Frame time p50 / p95 / p99 | 50.0 / 66.7 / 83.4 ms |
| Browser | Headless Chromium 161.0.8219.4 |
| WebGL renderer | ANGLE / Vulkan / SwiftShader (software) |
| Browser logical concurrency | 12 |
| Host | Windows 11 Pro, build 26300 |
| CPU model | Not exposed by this VM |

This run uses SwiftShader and is not a measurement of a conventional PC with a hardware GPU. It does not demonstrate the 60 FPS target. A hardware-backed run at 1920 x 1080 with a dense level and repeated transforms is still required. The 60-second headless physics benchmark is separate from rendering.

The build after adding the first ten worlds, per-form procedural textures, wind currents, grip controls, elastic rebounds, a procedural neon-city skyline, and safe animation-loop shutdown completed with the main application chunk at 665.17 kB (170.16 kB gzip) and the lazily loaded Rapier chunk at 3,405.44 kB (1,301.56 kB gzip). Vite reports the Rapier chunk above its 500 kB advisory threshold; it is loaded when the player starts a level, rather than at menu startup.
