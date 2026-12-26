# NIGHTSHIFT · The Last Frequency

[Daily Rescue](https://gautambytes.github.io/NIGHTSHIFT/#daily) · [Play the browser edition](https://gautambytes.github.io/NIGHTSHIFT/#tour) · [Watch 90 seconds](https://gautambytes.github.io/NIGHTSHIFT/film.html) · [Review the live test](proof/README.md)

![Nightshift station above Earth](proof/cover.jpg)

Piper’s first call is about his missing sister. Tune an orbital radio, rescue five pilots across nine signals and find Nova on a frequency only your first two rescues could have produced.

**Try it in 30 seconds.** Open the tour, play the center cue, choose the one-switch rescue and press Space when you hear that bright ping again. The browser edition uses no camera, login or key. Manual flight and the explicitly labeled simulation are also available.

## Live setup

Tested locally on an Apple Silicon Mac with Node 24 and Chrome. From this folder run `npm ci --ignore-scripts` then `npm start`. Open http://127.0.0.1:4571. For a different port use `PORT=4572 npm start`. No external app server is needed for manual play.

- **Camera-free**. Select Manual flight. Drag the dial or use the arrow keys. Follow the lower tone to the left and the higher tone to the right. The mint band marks the target. Press Space or Transmit on a centered ping. The five rescue sequences require one, one, two, two and three locks.
- **Single switch**. Choose Single-switch flight. Let the radio scan. Press Space to transmit on a centered tone. The sweep continues automatically. The wide lock option increases tolerance. Use headphones for panning. D toggles a dark screen, P pauses and R repeats the current spoken cue. A local English system voice is needed for speech. The direction and frequency cues are also visible.
- **Simulation**. The Flight guide provides synthetic tuning. Press Space when centered to rescue each pilot. It uses neither the native SDK nor a camera. It is a diagnostic demonstration, not evidence of a live integration.
- **Live camera**. Review [consent and handling](docs/PRIVACY.md). Register at https://physiology.presagetech.com/auth/register. Check free credits first. Visit /setup.html on the same local origin and save your key. Keep .env private. Allow camera access to the Node host if macOS asks. Choose Start shift, read the disclosure and only opt in if everyone in view agrees. Breathe naturally in even light. Press Transmit or Space when centered. Optionally enable visual speaking detection before starting to use mouth activity as your switch. Do not hold your breath. Signal quality and warm-up time vary. If the signal never becomes usable, pause or switch to manual. Always check the camera indicator goes off. Use no paid plan.

### Head steer

Choose Start shift and check Head steer before previewing the camera. Keep your face pointed at the screen. Center for a second after warmup, then slide a little sideways without rotating your head. The radio follows your position. Start with a small movement of about 1 cm. An angle warning can appear while tracking still works. Only fresh, stable landmarks can steer. Missing or multiple faces pause steering. Press Space on the centered ping. To swap between Breath and Head steer, pause and resume with your preferred input. This starts a new SDK session and can use additional credits. A change mid-flight is reported as mixed controls.

### Visible speech and chest movement

Choose Use hands-free setup for Chest motion plus speech, then confirm consent. Wait for the mint prompt. When prompted, say “bring them home” once, then pause. In Guided mode with Wide lock, an early speech trigger waits up to six seconds for the next real crossing. Tracking loss, pausing or changing assist settings cancels it. The flight recorder counts queued links as timing assists. Challenge mode requires precise timing. The camera sees speech activity. Any visible speech can trigger a transmission. No word recognition or microphone is involved. Breathe normally throughout play.

Breath mode requires the SDK’s stable rate flag. Chest motion is an optional game control when a stable rate is unavailable. It uses changing upper-chest trace values that can also reflect unrelated motion. It keeps camera validation, stale and flat-signal checks. The results distinguish the two modes.

## Verification

Run `npm test` for core state transitions and synthetic SDK data. With the local server running, run `npm run check` with PORT set to the same port. Run `node tests/integration.mjs` separately for the camera-free transport test on port 4577. It injects a synthetic packet source into the server and uses real SmartSpectra protobuf encoding and decoding. It never opens the camera. Do not use that test session to demonstrate live sensing.

The live path is sensor.mjs → loopback server → public/app.js → public/engine.js → public/postcard.js. The interface and procedural scene use Canvas 2D. public/audio.js generates directional tones. The local browser only receives normalized control values and status. A new signal source can be used mid-shift with manual takeover. A mixed-mode run should be described as such.

## What still needs field testing

Head steer and Chest motion have each completed a real Mac camera shift. Chest motion completed nine assisted or direct speech transmissions. Strict Breath still needs a complete five-ship trial. Test recognition reliability, timing, lighting and accessibility across more devices and players. The automated tests do not establish physical camera behavior, real-world accessibility or end-user safety. No diagnosis or treatment is offered. Camera-free play remains available.

Typography uses Anton and Space Grotesk from Fontsource. See docs for font licenses. Install third-party dependencies via the lockfile. Do not distribute dependencies, environment files, user recordings or credentials with the source.

## The last frequency

Before playing, try Check sound to identify the three radio cues. Enable mono if using a single speaker. In the last rescue, Nova returns the two frequencies used to reach Piper and Atlas. Tune to their midpoint to reunite the fleet. A replay preserves the original route. See [the test notes](proof/README.md) for details.

## Local live verification

With the game server running, run `node tests/live.mjs --head` for Head steer or `node tests/live.mjs` for Breath in this directory. Within three minutes, choose Check framing locally, center your face and upper chest, confirm included credits and start the camera. The test uses live input for up to three minutes and clicks Transmit automatically unless you specify `--speech`. Run `node tests/live.mjs --speech` to require all nine transmissions from visual speech. Add `--movement` for Chest motion. Leave speech off only for the automatic button test. The result describes the sensor and game path only. It does not measure human reaction time. A successful test requires the ready state, nine links, a SmartSpectra-only finish and session shutdown. Run `node tests/framing.mjs` separately to test preview cleanup with a synthetic camera.


## Follow the signal

| File | Responsibility |
|---|---|
| [sensor.mjs](sensor.mjs) | SmartSpectra camera lifecycle, timestamps, calibration, stability and visible speech |
| [server.mjs](server.mjs) | Loopback-only server, consent checks, private key setup and session timeout |
| [public/app.js](public/app.js) | Live polling, timing assistance, pause and input changes |
| [public/engine.js](public/engine.js) | Radio targets, order, decoys, lock rules and the final midpoint |
| [public/postcard.js](public/postcard.js) | Turn the tuning path into a star map |

![Example manual flight postcard](proof/star-map.png)

Read [camera and storage details](docs/PRIVACY.md) before starting a scan. The public Pages branch contains the camera-free experience and the film. The local app is served from the main branch.

## Storm Run

[Try the optional challenge](https://gautambytes.github.io/NIGHTSHIFT/#storm) · [Rules and scoring](docs/STORM.md)

Nine links, no countdown. After Piper, decoy carriers also ping. At Lumi, choose a shield against one miss or wager your extra precision points on a clean finish. Listen for Sol’s code, then use your own first two landings to bring Nova home. Replay the same puzzle to compare scores, or choose a new storm.

![The Shield and Boost bands on Lumi’s dial](proof/storm.png)

The film includes the latest daily route and an earlier live test. Storm is optional and has separate browser and synthetic SDK checks. With a local server running, use `node tests/storm.mjs`. For the camera-free test of head and speech packets, run `node tests/storm-sensor.mjs` on a free port 4643. No new human camera trial is claimed.

## Daily Rescue and the crew locker

A new shared Storm route opens at midnight UTC. Ion echoes create decoys, ice fog narrows the bands and solar pulses change their width. Earn a badge for each pilot, then equip Lagoon, Sunburst or Eclipse. Your best scores, suit choice and badges stay in your browser.

[How to unlock each suit](docs/STORM.md) · [3D models and WebGL fallback](studio/README.md)

![Eclipse suit selected on the Nightshift home screen](proof/crew.png)

Run `node tests/daily.mjs`, `node tests/crew.mjs` and `node tests/wardrobe.mjs` with a local server running. These use isolated browser profiles. The browser edition needs no device permissions.
