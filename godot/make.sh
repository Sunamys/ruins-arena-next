#!/usr/bin/env bash
# bash godot/make.sh : makes the Godot test from nothing. Needs npm ci and ffmpeg. Fetches Godot (kept in GODOT, by default ~/.cache/godot-test), carries the art, movements and sounds out of the game, and writes the page to dist/godot-page. SKIP=1 leaves out the carrying.
set -euo pipefail; cd "$(dirname "$0")"; V=4.7.1; AT=${GODOT:-$HOME/.cache/godot-test}; G=$AT/Godot_v$V-stable_linux.x86_64; T=$HOME/.local/share/godot/export_templates/$V.stable; URL=https://github.com/godotengine/godot/releases/download/$V-stable; mkdir -p "$AT" "$T"
[ -x "$G" ] || { curl -sSL -o "$AT/g.zip" "$URL/Godot_v$V-stable_linux.x86_64.zip"; unzip -oq "$AT/g.zip" -d "$AT"; rm "$AT/g.zip"; }
[ -f "$T/web_nothreads_release.zip" ] || python3 pick.py "$URL/Godot_v$V-stable_export_templates.tpz" web_nothreads_release.zip "$T"
if [ -z "${SKIP:-}" ]; then node export/carry.cjs; python3 export/sounds.py; cp ../node_modules/@fontsource/uncial-antiqua/files/uncial-antiqua-latin-400-normal.woff2 game/art/hand.woff2; fi
cd game; "$G" --headless --import >/dev/null 2>&1
# Its own way of taking things in: every step of a movement, no thinned-out shapes, pictures kept small.
if grep -q 'animation/fps=30' art/arthur.glb.import; then sed -i 's/animation\/fps=30/animation\/fps=60/;s/generate_lods=true/generate_lods=false/;s/ensure_tangents=true/ensure_tangents=false/' art/*.glb.import; sed -i 's/compress\/mode=0/compress\/mode=1/;s/lossy_quality=0.7/lossy_quality=0.9/;s/mipmaps\/generate=false/mipmaps\/generate=true/' art/*.png.import art/*.jpg.import; "$G" --headless --import >/dev/null 2>&1; fi
O=../../dist/godot; P=../../dist/godot-page; rm -rf $O $P; mkdir -p $O $P; "$G" --headless --export-release Web $O/index.html >/dev/null 2>&1; test -s $O/index.pck
gzip -9c $O/index.wasm > $P/engine.bin; gzip -9c $O/index.pck > $P/game.bin; cp $O/index.js $P/engine.js; cp $O/index.audio.worklet.js $O/index.audio.position.worklet.js $P/
python3 - $O $P <<'PY'
import sys,os,json
o,p=sys.argv[1:]; s=lambda f:os.path.getsize(f); d={'index.wasm':{'file':'engine.bin','size':s(p+'/engine.bin'),'open':s(o+'/index.wasm')},'index.pck':{'file':'game.bin','size':s(p+'/game.bin'),'open':s(o+'/index.pck')}}
open(p+'/index.html','w').write(open('../page.html').read().replace('/*PARTS*/{}',json.dumps(d)))
PY
ls -la $P
