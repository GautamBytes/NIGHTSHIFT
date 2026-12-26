# The orbital crew

The five pilots are original procedural Three.js meshes. Their animation runs on the landing screen only. During play and on the postcard screen, small portraits use local WebP assets to keep rendering light. The sprites also work when WebGL is unavailable. The controls and the SDK do not depend on Three.js.

The prebuilt module and forty body and portrait images ship in public. The runtime does not download packages from a CDN. For a rebuild from the project root, install the main package, run npm ci --prefix studio and run bash studio/build.sh. To rebuild the portraits, start the game on port 4671, create an evidence directory, then run node studio/portraits.mjs in a second terminal. The original geometry lives in studio/crew.js. Pilot zero uses pilot0.webp for the full body and pilot5.webp for the close-up. The three alternate suits use the same numbering with a suit prefix.

Type uses Lilita One and Nunito from Fontsource. The game includes their font licenses and the Three.js license in docs.
