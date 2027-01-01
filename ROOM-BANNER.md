# Animated Cologne room banner

The profile displays a six-second animated GIF generated from Cologne's local date, time and model-based current weather. The clock and calendar show the generation time. The weather and animation are a snapshot, not an interactive or continuously ticking clock.

The workflow targets four refreshes an hour, at minutes 7, 22, 37 and 52 UTC. Cologne display times use `Europe/Berlin`, including daylight saving time. GitHub Actions can run late and GitHub's image cache can retain an earlier image. The visible timestamp and `assets/room-status.json` make the snapshot age explicit. GitHub may disable scheduled workflows on inactive public repositories after 60 days; manual runs remain available from Actions.

Each refresh reads the existing room's `scene.js`, `weather.js` and local track thumbnail from my lifecycle repository. It fetches Open-Meteo's weather for fixed central-Cologne coordinates. It does not fetch or embed music. If the weather API fails, it displays estimated daylight and labels weather unavailable.

The workflow commits only the generated GIF, status JSON and the marked room block in the profile README. It updates the image URL's version parameter to reduce stale-image caching. Other README content is preserved. The live room remains the destination of the image link.

To run it manually: open Actions, select **Refresh Cologne room GIF**, then select **Run workflow** on `main`.

For a local render, install `@napi-rs/canvas@0.1.100` and FFmpeg, set `ROOM_SOURCE_DIR` to the existing room directory, and run `node scripts/render-room.cjs`. The README must contain `COLOGNE_ROOM_START` and `COLOGNE_ROOM_END` HTML comment markers.

The official GitHub Actions used are `actions/checkout@v6` and `actions/setup-node@v6`. The ephemeral workflow token needs contents write permission to publish the generated files. No personal access token or new secret is required.
