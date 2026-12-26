# What the camera actually did

[Watch the film](https://gautambytes.github.io/NIGHTSHIFT/film.html) · [Live event timeline](session.txt) · [Original completion screen](live-complete.png)

In a MacBook camera session, the player naturally moved and spoke. No scripted clicks, keyboard tuning or injected signals drove the five rescues. The camera detected visible speech. The player never had to provide microphone access.

| Pilot | Final link, seconds after the test began | Links so far |
|---|---:|---:|
| Piper | 45 | 1 |
| Atlas | 52 | 2 |
| Lumi | 103 | 4 |
| Sol | 148 | 6 |
| Nova | 160 | 9 |

The final panel reported 137 seconds of game time. Warmup and tracking pauses are excluded from that clock. The session recorded 20 speech events. Nine successful links used speech, eight with timing assistance. Calls can expire or occur during a pilot reply. Zero scored misses does not mean every spoken phrase was recognized. The camera stopped on completion.

This was Chest motion mode. It uses a changing upper chest trace even when the breathing-rate verdict is uncertain. Speaking can itself move the chest. A separate strict Breath attempt rescued one pilot. Head steer brought home all five with a browser script pressing Transmit on target. Those are different tests.

Gautam recorded his face and voice separately for the illustrated tuning example. This is labeled as a reenactment. The app does not record players. These shots explain the controls and are separate from the recorded evidence. The demonstration includes an actual camera framing pause and an event replay from the earlier successful build. The replay uses logged states at rounded times. We did not record a continuous video of the five-ship live run. The original results screen predates the revised map and dialogue. The newer manual sequence illustrates the current ending. The Daily Rescue shown in the film used automated dial inputs on the real game, separate from the camera test.

## Playing without a visual target

In a separate camera-free single-switch trial on the release build, the player pressed Space with the dark-screen overlay active. The first two presses missed. A 790 Hz center cue at 33.905 seconds was followed by Space at 34.130 seconds and Piper's rescue. Film cues are rendered from the game event timings. The full automated sound test uses emitted oscillator frequencies to complete all nine links. This does not establish usability for blind or low-vision players.

## Where the design changed

- A face-angle warning could coincide with stable facial landmarks. The game accepts fresh, stable landmarks while showing the advisory. Multiple faces, excessive movement and missing data stop control.
- A strict rate estimate could disappear during speech. Chest motion is an explicit alternative. The user can always return to manual controls.
- At 30 frames per second, a short call could be missed. A quiet interval now arms one trigger. It requires three stable detected samples spanning at least 55 ms. Guided Wide lock can queue one call for up to six seconds. It still needs a real target crossing.
- Nova's final target is halfway between the first two accepted radio positions. Every marker on the new [example map](star-map.png) uses its own final accepted frequency. Its path comes from the manual demonstration.

## Optional Storm Run

The original game and its film remain the main demonstration. In separate automated browser runs on the same Storm route, missing Sol’s second note once gave 1,650 points with Shield and 1,510 with Boost when every retained link was precise. A clean Boost run can reach 2,000. In Storm, head steering keeps a continuous response through the dial midpoint so a player can reach a target just beside neutral. Regular Head steer retains the neutral zone used in the original test.
