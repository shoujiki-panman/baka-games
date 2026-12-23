#!/bin/sh
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender; rm -f fin3.log
$B -b --python-exit-code 1 -P cabin_n.py -- cock night 2560 220 > n1.log 2>&1
$B -b --python-exit-code 1 -P cabin_n.py -- env night 256 200 > n4.log 2>&1
$B -b --python-exit-code 1 -P cabin_n.py -- wheel night 1560 100 > n5.log 2>&1
echo FIN > fin3.log
