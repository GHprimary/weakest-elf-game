# Weakest Elf (Christmas Weakest-Link party game)
Node + express + ws + qrcode. `./start.sh` runs it on :3100 (log: server.log). Set `PUBLIC_URL=https://...` before start.sh so the QR code points at an address phones can reach.
- TV: http://localhost:3100/host (QR lobby, emoji characters, kick ✖ / ban ⛔ by hovering a player, round clocks ±, gingerbread Begin, candy-cane curtain).
- Phones: /join?code=XXXX. Host dock (move the mouse): Pause (Space), Skip question (S), End round (E), Players (kick/ban).
- Rules engine: server.js. Questions: questions.json (built from qsrc/*.txt by `node qsrc/build.js`). 427 questions: 108 easy, 110 medium, 106 hard, 103 expert.
- Tests: `node sim.js` (spawns a test server on :3199 with WE_DEBUG=1 and runs bot games with 3, 6, 10 and 16 players). Screenshots: `cd tools && node shots.js` (server on :3198), saved to screenshots/.
- WE_DEBUG must never be set in production (it lets the host socket read answers).

## Audio (Dec 11)
- public/sfx.js = every sound effect, synthesized with Web Audio (no samples); public/music.js = background music, also synthesized: public-domain melodies (Jingle Bells, Deck the Halls, We Wish You a Merry Christmas) arranged at 170-178 BPM with bass, chord chops, drums and sleigh bells; key rises a tone each time through the playlist. Music ducks under sound effects. TV cues live in public/hostsnd.js (hostSounds), phone cues in playui.js sfx().
- Music starts on the host's first click/keypress (browser rule); a small hint shows until audio is unlocked. The 🎵 button mutes everything. The old mp3 recordings in public/music/ are no longer used (still public domain, kept on disk).
- Tests: tools/audiotest.js (renders every effect offline to logs/audio/*.wav and prints peak/RMS), tools/e2e-audio.js (real TV page + bot phones, prints every sound cue), tools/public-test.js <base url> (page/ws check through a tunnel or localhost).
## Test question pack
- questions-silly.json (100 goofy placeholder questions, 25 per tier). QSET=silly in the environment makes it the default; /host?qset=silly or /host?qset=real picks it per game. Without either, the real questions.json is used. The TV shows a yellow "TEST QUESTIONS" badge under the game name in silly mode.
- ./start-public.sh [QSET=real] tries a cloudflared quick tunnel then starts the server detached (logs/server.log, logs/tunnel.log). cloudflared needs outbound port 7844, which this box blocks, so the tunnel cannot register here; set PUBLIC_URL to any reachable address instead.
- Switch back to real questions: ./start.sh (no QSET) or open /host?qset=real.

