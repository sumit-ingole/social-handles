#!/bin/sh
# Free voice tools for Reels, about 350 MB, kept in .cache/reel, which Git ignores. Run once per machine.
# Kokoro-82M, Apache 2.0: https://huggingface.co/hexgrad/Kokoro-82M. The voice is a 60/40 blend of two of its male voices.
set -e
cd "$(dirname "$0")/../.."; mkdir -p .cache/reel; cd .cache/reel
[ -x v/bin/python ] || python3 -m venv v
v/bin/pip install -q kokoro-onnx==0.7.0 soundfile==0.14.0 scipy==1.18.1 faster-whisper==1.2.1
URL=https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231
get() { [ -s "$2" ] || { curl -fsSL "$URL/$1" -o "$2.part" && mv "$2.part" "$2"; }; }
get onnx/model.onnx model.onnx; get voices/am_michael.bin a.bin; get voices/am_fenrir.bin b.bin
v/bin/python -c "
import numpy as np
a,b=[np.fromfile(f,'float32').reshape(510,1,256) for f in('a.bin','b.bin')]
np.savez('voices.npz',mix=a*.6+b*.4)"
echo Ready
