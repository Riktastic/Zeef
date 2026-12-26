// Links and names of channels and accounts.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/sites/youtube/channels.js');
require('../../src/sites/social/accounts.js');
require('../../src/sites/music/artists.js');
require('../../src/sites/music/known-artists.js');
const Z = globalThis.Zeef;
const ID = 'UC' + 'a1_-'.repeat(5) + 'Zz'; // looks like a real channel id

test('channel keys', () => {
  eq(Z.channelKey('@SomeName'), '@somename');
  eq(Z.channelKey('/@SomeName/videos'), '@somename');
  eq(Z.channelKey('https://www.youtube.com/@Some.Name?x=1'), '@some.name');
  eq(Z.channelKey('/@%C3%89t%C3%A9'), '@été');
  eq(Z.channelKey(`/channel/${ID}/about`), ID);
  eq(Z.channelKey(ID), ID);
  for (const s of ['', '/watch?v=1', 'hello', 'mail@example.com']) eq(Z.channelKey(s), '');
});

test('list parsing', () => eq([...Z.parseList(`# c\n! c\n@A\r\n@a\n${ID}\nhttps://youtube.com/@B\njunk`)].join(), `@a,${ID},@b`));

test('accounts', () => {
  const k = Z.accountKey;
  eq(k('x', '/JanJansen'), 'x:/janjansen');
  eq(k('x', '/JanJansen/status/12'), 'x:/janjansen');
  eq(k('linkedin', 'https://nl.linkedin.com/in/Jan-Jansen-1?x=1'), 'linkedin:/in/jan-jansen-1');
  eq(k('facebook', 'https://www.facebook.com/profile.php?id=12&x=1'), 'facebook:/12');
  eq(k('facebook', '/groups/5/'), '');
  eq(k('linkedin', '/in/'), '');
  eq(k('reddit', '/user/Bot9/'), 'reddit:/user/bot9');
  eq(k('x', '/'), '');
});

test('artists', () => {
  const id = '4PbKVheWA7ToOxOrqqzjol';
  for (const link of [
    `https://open.spotify.com/artist/${id}?si=x`,
    `https://open.spotify.com/intl-nl/artist/${id}`,
    `spotify:artist:${id}`,
    `spotify:${id}`
  ])
    eq(Z.listKey(link), `spotify:${id}`);
  for (const other of [`https://open.spotify.com/album/${id}`, `https://open.spotify.com/artist/${id}x`, 'Some Band', '']) eq(Z.listKey(other), '');
  eq(Z.listKey(`https://music.youtube.com/channel/${ID}`), ID); // on YouTube Music an artist is a channel
  // only the id counts: this name is also in use by a real band
  eq([...Z.parseArtists(`artist,id\r\n"Band, The",${id}\r\nBand,tooshort\n`)].join(), `spotify:${id}`);
});

test('names of artists', () => {
  const id = '4PbKVheWA7ToOxOrqqzjol';
  const names = Z.artistNames(`artist,id\n"Band, ""The""",${id}\n`);
  eq(names[`spotify:${id}`], 'Band, "The"');
  eq(Object.keys(names).length, 1);
});

test('the included artists are all usable', () => {
  eq(Z.knownArtists.length > 700, true);
  eq(Z.knownArtists.filter(k => Z.listKey(k) !== k).join(), '');
});
