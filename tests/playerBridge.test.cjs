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
