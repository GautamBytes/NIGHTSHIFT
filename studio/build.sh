set -eu
studio/node_modules/.bin/esbuild studio/crew.js --bundle --format=esm --minify --outfile=public/crew.js
