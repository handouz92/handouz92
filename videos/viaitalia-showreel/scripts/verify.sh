#!/usr/bin/env bash
# Verify the final MP4: stream specs, exact frame count, loudness, and a contact sheet of the encoded frames.
set -euo pipefail
cd "$(dirname "$0")/.."
F=out/viaitalia-showreel.mp4
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_read_frames,color_space,color_primaries,color_transfer,color_range -of default=nw=1 "$F"
ffprobe -v error -show_entries format=duration,size,bit_rate -of default=nw=1 "$F"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels,duration -of default=nw=1 "$F"
ffmpeg -hide_banner -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" | tail -3
mkdir -p out/stills
ffmpeg -v error -y -i "$F" -vf "select='eq(n\,6)+eq(n\,84)+eq(n\,192)+eq(n\,264)+eq(n\,330)+eq(n\,450)+eq(n\,564)+eq(n\,594)+eq(n\,660)+eq(n\,744)+eq(n\,846)+eq(n\,972)+eq(n\,1000)+eq(n\,1134)+eq(n\,1236)+eq(n\,1374)+eq(n\,1446)+eq(n\,1512)+eq(n\,1590)+eq(n\,1740)',scale=216:384,tile=10x2:padding=6:color=0x3c3c3c" -frames:v 1 out/stills/contact.png
