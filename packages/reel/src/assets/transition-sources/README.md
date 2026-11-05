# Transition demo scenery

Generated with the built-in imagegen tool on 2026-11-05, then copied into this workspace. These are build-time authoring sources; the application loads only generated GIFs/WebP posters from the adjacent `transitions` directory. No remote image or AI request is made by the application.

- `alpine-lake.png` — `E:/evetry/lab/packages/reel/src/assets/transition-sources/alpine-lake.png`
- `tropical-beach.png` — `E:/evetry/lab/packages/reel/src/assets/transition-sources/tropical-beach.png`

Final prompt for alpine-lake.png:

> Create a photorealistic scenic landscape photograph, wide horizontal 16:9 composition, for the first shot in a video editor transition demo. A pristine turquoise alpine lake reflecting tall mountains, green meadow and pine forest, clear morning light and a vivid blue sky. Beautiful clean cinematic nature photography with strong distinct foreground, middle and background. No people, no buildings, no lettering, no watermark, no border. This must be one full-bleed landscape image.

Final prompt for tropical-beach.png:

> Create a photorealistic scenic landscape photograph, wide horizontal 16:9 composition, for the second shot in a video editor transition demo. A pristine tropical beach with white sand, turquoise sea, green palm trees and a dramatic warm sunset sky. Beautiful clean cinematic nature photography with a clear coastline and strongly distinct foreground, middle and background. No people, no buildings, no lettering, no watermark, no border. This must be one full-bleed landscape image.

To regenerate the GIFs/posters after changing the renderer, run `node scripts/generate-reel-transition-previews.mjs http://127.0.0.1:4100` from the workspace root with Vite running. Append preset IDs (for example `jump`) to regenerate only those effects. The optional tool uses ffmpeg and Playwright installed under `artifacts/browser-qa`; neither is a runtime application dependency. Preview source images remain unchanged. Normal effects use 18 fps; quick effects use 40 fps to preserve their actual 0.14–0.28 second motion.
