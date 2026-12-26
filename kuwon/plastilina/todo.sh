export NODE_PATH=$(npm root -g) N=4 E=.65; P=$(python3 -c "import json;print(int(json.load(open('g.json'))['T']*12))"); rm -rf cu; a=$((P/3)); b=$((2*P/3))
node graba.js cu 0 $a & node graba.js cu $a $b & node graba.js cu $b $P & wait; bash une.sh
