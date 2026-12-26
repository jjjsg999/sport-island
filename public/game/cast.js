// cast.js: who can play. A character is only this plain list of features, so one that a player makes later can be stored and drawn the same way.
// style: hair. extra: glasses, moustache, beard, freckles, visor. size and wide: 1 is a normal adult. The shirt comes from the player's own colour.
(function (root) {
'use strict';
const c = (id, name, skin, hair, cheek, accent, style, more) => ({ id, name, skin, hair, cheek, accent, style, extra: [], size: 1, wide: 1, ...more });
root.CAST = [
  c('poppy', 'Poppy', 0xf3c39a, 0x4a2a1a, 0xef9a80, 0xffffff, 'pony'),
  c('leo', 'Leo', 0xe9b48a, 0x20161a, 0xe08d68, 0xffffff, 'spike'),
  c('suki', 'Suki', 0xf6d2b0, 0x191a26, 0xf2a08e, 0xff8fa8, 'bun'),
  c('milo', 'Milo', 0x8d5a3b, 0x1d1411, 0x7a4427, 0xffffff, 'curls', { extra: ['glasses'] }),
  c('nina', 'Nina', 0xf7d3b4, 0xc65a2e, 0xf09a80, 0x9fe3c0, 'braids', { extra: ['freckles', 'visor'] }),
  c('theo', 'Theo', 0xd99a6c, 0x3b2417, 0xc47d52, 0x17324d, 'cap', { extra: ['beard'], wide: 1.14, size: 1.04 }),
  c('wing', 'Uncle Wing', 0xf0c49a, 0xdfe3e6, 0xe39a7a, 0x17324d, 'bald', { extra: ['glasses', 'moustache'], wide: 1.08 }),
  c('fa', 'Auntie Fa', 0xf6cfa9, 0xc9ccd4, 0xee9a86, 0xd9568a, 'perm', { extra: ['glasses', 'visor'], size: .95 }),
  c('bo', 'Bo', 0xf3c39a, 0x20161a, 0xf09a80, 0xffffff, 'bowl', { size: .82 }),
  c('kit', 'Kit', 0xb9774d, 0x2a1a12, 0xa65f3b, 0xffffff, 'pigtails', { size: .8, extra: ['freckles'] })];
// The computer's players. The shirt is part of who they are.
root.RIVALS = { kai: { ...c('kai', 'Kai', 0xb9774d, 0x20161a, 0xa65f3b, 0x2b4fa0, 'spike'), shirt: 0xf5f7f8, shorts: 0x17324d }, mei: { ...c('mei', 'Mei', 0xf6d2b0, 0x191a26, 0xf2a08e, 0x17324d, 'bun'), shirt: 0xff8fa8, shorts: 0xffffff }, bruno: { ...c('bruno', 'Bruno', 0xe9b48a, 0xd9772b, 0xe08d68, 0xffd23c, 'spike', { wide: 1.12, size: 1.04 }), shirt: 0x2f9e62, shorts: 0x17324d } };
// One for each place at the table: the phone's colour, and the clothes to match.
root.KITS = [{}, {}, {}, {}];
root.dress = () => { root.THEME.kits.forEach(([color, shirt, shorts], i) => Object.assign(root.KITS[i], { color, shirt, shorts })); for (const [id, [shirt, shorts, accent]] of Object.entries(root.THEME.rivals)) Object.assign(root.RIVALS[id], { shirt, shorts, accent }); }; root.dress();
root.CAST_BY = Object.fromEntries(root.CAST.map(p => [p.id, p]));
})(globalThis);
