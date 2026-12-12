#!/bin/bash
# (Re)start Weakest Elf on :3100 (does not touch the :3000 quiz-game). Set PUBLIC_URL=https://... so the QR points at a reachable address.
cd "$(dirname "$0")"
pkill -f "node server.js --weakest-elf" 2>/dev/null; sleep 1; rm -f public_url.txt
[ -n "$PUBLIC_URL" ] && echo "$PUBLIC_URL" > public_url.txt
PORT=3100 nohup node server.js --weakest-elf > server.log 2>&1 &
sleep 1.5; curl -s localhost:3100/health; echo
echo "TV/host: http://localhost:3100/host   Phones: http://localhost:3100/join"
