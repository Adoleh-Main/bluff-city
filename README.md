# Bluff City

An online bluffing card game for 2–8 players. One person creates a room and shares the link or 5-letter code; friends join from their phones. Each player only sees their own cards.

Play: https://adoleh-main.github.io/bluff-city/

- `index.html` is the whole game (built file, PeerJS bundled in).
- `src/engine.js` holds the rules, `src/net.js` the networking (spliced into `src/ui.html`), `src/ui.html` the screens, `src/sim.js` a random-game rules test (`node src/sim.js`).

The host's browser runs the game, so the host must keep the tab open. Messages go through a free public MQTT server over a secure WebSocket, end-to-end encrypted per player, so it works across any networks.
