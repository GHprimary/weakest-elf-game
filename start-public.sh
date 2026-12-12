#!/bin/bash
# Weakest Elf with the silly TEST question pack, optionally behind a public cloudflared quick tunnel (no account).
#   ./start-public.sh                      -> silly TEST questions; tries a *.trycloudflare.com tunnel to :3100
#   QSET=real ./start-public.sh            -> same but real questions
#   PUBLIC_URL=https://x.example ./start-public.sh  -> skip the tunnel, use this address in the QR code
# NOTE: cloudflared needs OUTBOUND port 7844 (QUIC / HTTP2). The Grok Bot box blocks it, so the tunnel cannot register here;
# the game still starts locally (silly mode) and the QR uses localhost until a reachable PUBLIC_URL is set.
# The trycloudflare address CHANGES every time a tunnel restarts; it is saved in logs/public-url.txt.
cd "$(dirname "$0")"; mkdir -p logs
QSET="${QSET:-silly}"; URL="${PUBLIC_URL:-}"
pkill -f "cloudflared tunnel --url http://localhost:3100" 2>/dev/null
if [ -z "$URL" ]; then
  : > logs/tunnel.log
  setsid nohup ~/bin/cloudflared tunnel --url http://localhost:3100 --no-autoupdate > logs/tunnel.log 2>&1 < /dev/null &
  for i in $(seq 1 30); do grep -q "Registered tunnel connection" logs/tunnel.log && break; sleep 1; done
  if grep -q "Registered tunnel connection" logs/tunnel.log; then URL=$(grep -oE "https://[a-z0-9-]+\.trycloudflare\.com" logs/tunnel.log | head -1); echo "$URL" > logs/public-url.txt
  else echo "TUNNEL FAILED (see logs/tunnel.log) - continuing locally"; pkill -f "cloudflared tunnel --url http://localhost:3100"; rm -f logs/public-url.txt; fi
fi
pkill -f "node server.js --weakest-elf" 2>/dev/null; sleep 1; rm -f public_url.txt
[ -n "$URL" ] && echo "$URL" > public_url.txt
PORT=3100 QSET="$QSET" setsid nohup node server.js --weakest-elf > logs/server.log 2>&1 < /dev/null &
sleep 2; curl -s localhost:3100/health; echo
B="${URL:-http://localhost:3100}"; echo "TV (host): $B/host"; echo "Phones:    $B/join   (or scan the QR on the TV)"; echo "Questions: $QSET"
