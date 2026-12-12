const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("the bridge only signals speech for a narrated item in a Spotify DJ context", () => {
  const events = {};
  const progress = [];
  const Player = {
    data: { context: { metadata: { lexicon_set_type: "your_dj" } }, item: { name: "DJ" } },
    addEventListener(name, cb) { events[name] = cb; },
    getProgress: () => 1250,
    isPlaying: () => true,
  };
  const Spicetify = { Player, Platform: {}, CosmosAsync: {} };
  const window = {
    Spicetify,
    async fetch(url, options) {
      if (url.endsWith("/progress")) progress.push(JSON.parse(options.body));
    },
  };
  const script = fs.readFileSync(require.resolve("../spicetify/player-bridge.js"), "utf8");
  vm.runInNewContext(script, { Spicetify, window, setInterval() {}, setTimeout() {}, clearTimeout() {} });

  assert.equal(progress.pop().dj, false); // a song called DJ in the mix
  Player.data.item = { metadata: { is_narration: "true" } };
  events.songchange();
  assert.equal(progress.pop().dj, true); // narration without a title
  Player.isPlaying = () => false;
  events.onplaypause();
  const paused = progress.pop();
  assert.equal(paused.dj, true);
  assert.equal(paused.playing, false);

  Player.data.context = { uri: "spotify:playlist:other" };
  events.songchange();
  assert.equal(progress.pop().dj, false);
  Player.data.context.uri = "spotify:playlist:37i9dQZF1EYkqdzj48dyYq";
  events.songchange();
  assert.equal(progress.pop().dj, true);
  Player.data.item = { name: "Next track", metadata: { is_narration: "false" } };
  events.songchange();
  const song = progress.pop();
  assert.equal(song.dj, false);
  assert.equal(song.pos, 1250);
});

test("the bridge reports the audio engine's position, unless it stands still", async () => {
  const events = {};
  const progress = [];
  let position = 5000;
  let step = 250;
  const Spicetify = {
    Player: {
      data: { item: { uri: "spotify:track:a", name: "Song" } },
      addEventListener(name, cb) { events[name] = cb; },
      getProgress: () => 9000,
      isPlaying: () => true,
    },
    Platform: {
      PlaybackAPI: { _isLocal: true },
      PlayerAPI: { _contextPlayer: { getPositionState: async () => ({ position: (position += step) }) } },
    },
    CosmosAsync: {},
  };
  const window = {
    Spicetify,
    async fetch(url, options) {
      if (url.endsWith("/progress")) progress.push(JSON.parse(options.body));
    },
  };
  const script = fs.readFileSync(require.resolve("../spicetify/player-bridge.js"), "utf8");
  vm.runInNewContext(script, {
    Spicetify, window, setInterval() {}, clearTimeout() {},
    setTimeout: (cb, ms) => { if (ms === 250) setImmediate(cb); },
  });
  const next = async () => {
    progress.length = 0;
    await events.onplaypause();
    return progress.pop();
  };
  await next();
  position = 5000;
  assert.equal((await next()).pos, 5500);
  step = 0; // a client that never refreshes it
  assert.equal((await next()).pos, 9000);
  step = 250;
  Spicetify.Platform.PlaybackAPI._isLocal = false; // playing on another device
  assert.equal((await next()).pos, 9000);
});
