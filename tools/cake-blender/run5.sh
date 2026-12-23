#!/bin/sh
cd "$(dirname "$0")"; rm -f fin5.log
for k in $1; do /Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P rivals2.py -- $k $2 > r_$k.log 2>&1; done
echo FIN > fin5.log
