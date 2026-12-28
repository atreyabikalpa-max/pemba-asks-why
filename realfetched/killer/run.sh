# bash run.sh <pieces> <list...>: renders missing pieces with 2 workers, each piece in a fresh browser with a time limit
cd /home/claude/sp; export FPS=60 QS='&res=0.88&aa=0&fxaa=1&shadow=2048&sub=2&shut=0.0085&nob=1&noao=1' SOFTWARE_GL=1; D=renders/pieces; N=$1; T=$(node -p "Math.floor(JSON.parse(require('fs').readFileSync('data/lines.json')).duration*60)"); mkdir -p $D
w(){ for pass in 1 2 3; do for ((i=$1;i<N;i+=2)); do [ -f $D/$i.mp4 ] && continue; timeout -k 5 1500 node tools/capture.mjs video $D/part$i.mp4 $(node -p "Math.floor($T*$i/$N)/60") $(node -p "Math.floor($T*($i+1)/$N)/60") && mv $D/part$i.mp4 $D/$i.mp4; done; done; }
w 0 & w 1 & wait; echo all-done
