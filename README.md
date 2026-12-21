# Bluff City

An online bluffing card game for 2–8 players. One person creates a room and shares the link or 5-letter code; friends join from their phones. Each player only sees their own cards.

Play: https://adoleh-main.github.io/bluff-city/

- `index.html` is the whole game (built file, PeerJS bundled in).
- `src/engine.js` holds the rules, `src/ui.html` the screens, `src/sim.js` a random-game rules test (`node src/sim.js`).

The host's browser runs the game, so the host must keep the tab open. Players connect peer-to-peer via the free PeerJS server.
