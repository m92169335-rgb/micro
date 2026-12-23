#!/bin/bash
# lms.sh max caso caso caso : misiones en paralelo
cd /tmp/claude-0/s/632897476271/scratchpad; M=$1; shift
for c in "$@"; do f=0; k=$c; [[ $c == *:* ]] && f=${c#*:} && k=${c%:*}; (H=libre MAX=$M FASE=$f timeout $((M+28)) node epl.js $k movil lm.js 2>&1 | cut -c1-330 | head -70 > lm_$k.txt)& done; wait
for c in "$@"; do cat lm_${c%:*}.txt; done
