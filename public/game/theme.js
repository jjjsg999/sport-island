// theme.js: every colour in the game, in one place: one set for each court.
// The quiet things (ground, city, crowd) stay soft, so the ball, the players and the buttons stand out.
(function (root) {
'use strict';
const night = { a: 0x14307c, mid: 0x3f69bd, b: 0xa3c4f0, sun: 0xfff1d8, si: 2.8, h: 0xa5b7ea, hg: 0x7b7490, hi: 1.95, p: [-10, 30, 10], s: [.4, .3, -1], g: 0x20305c, n: 0x142a5c, f: 0x2a4a90, hz: 0x6f92cf, cl: 0x4a5480, kc: 0xb9d0f2, km: .75, w: 1.15, l: 1.25, glow: .9, ex: 1.05, city: 0x4a5a86, floor: 0xbcc3e0 };
const T = {};
// Garden Lawn: mown stripes in two greens, deep green walls, and teal lettering with a white edge that lifts it off the grass.
T.lawn = {
  name: 'Garden Lawn', label: 'Garden lawn', turf: 'grass', court: 0x5c9c3f, ground: 0x93b957, line: 0xfcffe6, wall: [0x1f5c3d, 0x1f5c3d, 0x1f5c3d], trim: 0x4c9a68, post: 0x1c6a46, lamp: 0x2f6b4c, stand: [0x2c6e4b, 0xf0ebda], crowd: [0xfffdf4, 0xf6e6c4, 0xf2b8a0, 0xa9d3dc, 0xc7b4dc, 0xf3d878, 0xb9dcb4],
  kits: [['#e2552f', 0xe8582f, 0xffffff], ['#2f6fcb', 0x2f6fcb, 0xffffff], ['#e0a016', 0xf6bd2e, 0x1f5c3d], ['#a4479b', 0xa4479b, 0xffffff]], rivals: { kai: [0xffffff, 0x1f5c3d, 0x2f6fcb], mei: [0x9a6fd0, 0xffffff, 0xf6bd2e], bruno: [0xf6d9a0, 0x1f5c3d, 0xe8582f] },
  ui: { call: '#00808a', best: '#ec7a12', ink: '#173f2b', panel: '#fdfff6', soft: '#e6edd6', accent: '#00808a', onAccent: '#ffffff', deep: '#005f67', hi: '#f6b826', shade: '#0e2a1b' },
  pave: 0xe9e2cc, stone: 0xcfc7b0, bench: 0x9c7450, leaf: [0x4f9a47, 0x62ab52, 0x458d42], trunk: 0x94765a, hills: [0x6fa86f, 0x7bb27b, 0x75ad75, 0x85ba85], homes: [0xf0dccb, 0xf3e8cf, 0xd6e6dc, 0xf3f1ea, 0xd8e5ea, 0xe8cfc3, 0xe3dfe8], kowloon: [0x8fb08c, 0x98b896, 0x8bac89], rock: 0xb3aa98, brick: 0xc08068, cream: 0xf5ead6, dome: 0x8b9da2, signs: ['#c4544a', '#2f8a80', '#3f6fa3', '#d9a441', '#a4567a', '#cf7a4a'],
  glass: [0xdfeaec, 0xeaf0ee, 0xd3e3e7, 0xf0ebdf, 0xe2e9e6, 0xd9e4dc, 0xf0e2d8, 0xcddfe6], tower: 0xeef3f4, gold: [0xf1e6c8, 0xdcc07e], prism: 0x9cc3d2, prismGlow: 0x2c5a6c, hall: 0xf4f7f6, shore: 0xdcdfda, ferry: 0x3f8f79, sails: 0xc9574a, sailRib: 0x8f3b32, hull: 0x7d5a42, yacht: 0xf6e3b4,
  day: { a: 0x3b9fe6, b: 0xe6f6f2, sun: 0xfff3d2, si: 2.9, h: 0xe9f4f8, hg: 0xc9d49a, hi: 1.75, p: [-16, 28, 14], s: [-.5, .5, -.8], g: 0x5a4a2a, n: 0x5fc0c0, f: 0x2f8fb4, hz: 0xcfe9ea, cl: 0xffffff, kc: 0xffffff, km: .6, w: 0, l: .15, glow: 0, ex: 1.14 },
  sunset: { a: 0x5f8fd0, mid: 0xf7bba6, b: 0xffd896, sun: 0xffd8ab, si: 2.35, h: 0xffe9dc, hg: 0xd9b79c, hi: 2.35, p: [-26, 18, 4], s: [-.55, .12, -1], g: 0x9a5c30, n: 0xb9c6cf, f: 0x7f9cc4, hz: 0xffdcbd, cl: 0xfff0e2, kc: 0xfff0e2, km: .8, w: .16, l: .6, glow: .2, ex: 1.04 },
  night
};
// Blue Hard Court: blue inside, sea green outside, fine tiles underfoot. The same edged lettering, in deep blue.
T.hard = {
  name: 'Blue Hard Court', label: 'Blue court', turf: 'tile', court: 0x3c62b6, ground: 0x5fa69b, line: 0xffffff, wall: [0x23786c, 0x23786c, 0x23786c], trim: 0xe9e6d6, post: 0x1f8a72, lamp: 0x3c7f78, stand: [0xe6ecec, 0x3f73bd], crowd: [0xffffff, 0xf4e8d2, 0xf0a896, 0xa9cbe6, 0xf3d47c, 0xc3b6de, 0xb4d8c8],
  kits: [['#e85a48', 0xf0604d, 0xffffff], ['#e2a71a', 0xf8c233, 0x23407e], ['#3fa35c', 0x43ad63, 0xffffff], ['#9a5cc6', 0x9a5cc6, 0xffffff]], rivals: { kai: [0xffffff, 0x23407e, 0x23786c], mei: [0xf79bb0, 0xffffff, 0x23407e], bruno: [0xf6e2b4, 0x23786c, 0xf0604d] },
  ui: { call: '#1c49a6', best: '#ec7a12', ink: '#1b2f63', panel: '#ffffff', soft: '#e3edee', accent: '#1c49a6', onAccent: '#ffffff', deep: '#12327a', hi: '#f8bf2f', shade: '#101d40' },
  pave: 0xe6e6dc, stone: 0xc6cbc4, bench: 0x8d7460, leaf: [0x4a9455, 0x5aa563, 0x40874c], trunk: 0x7d6a5a, hills: [0x6aa27c, 0x77ad88, 0x70a882, 0x82b592], homes: [0xe6dcd3, 0xebe6d8, 0xd2dfe0, 0xeef0f0, 0xcfdce8, 0xddd0cc, 0xdad9e4], kowloon: [0x7c9c84, 0x86a58d, 0x779780], rock: 0xa8a59c, brick: 0xa9685a, cream: 0xefe9de, dome: 0x7e92a2, signs: ['#b8473f', '#2f7a63', '#24589a', '#d9a941', '#8a4a78', '#c26a3f'],
  glass: [0xd6e3ee, 0xe6edf3, 0xc6d8e8, 0xeae9e4, 0xdbe5ed, 0xcfdce6, 0xe9e2dc, 0xbcd1e3], tower: 0xe9eff5, gold: [0xeadfc4, 0xe0b354], prism: 0x7fa9cf, prismGlow: 0x1d3f66, hall: 0xf1f5f8, shore: 0xd3dbe2, ferry: 0x2f7a63, sails: 0xb8473f, sailRib: 0x7f2f2a, hull: 0x6d4f3e, yacht: 0xffffff,
  day: { a: 0x3594e6, b: 0xdff1f8, sun: 0xfff4e0, si: 2.9, h: 0xe6f0fa, hg: 0xbcd3c8, hi: 1.75, p: [-16, 28, 14], s: [-.5, .5, -.8], g: 0x4e4630, n: 0x62acc6, f: 0x2f77ab, hz: 0xcfe3ef, cl: 0xffffff, kc: 0xffffff, km: .6, w: 0, l: .15, glow: 0, ex: 1.14 },
  sunset: { a: 0x4f7fcc, mid: 0xf2b0a8, b: 0xffd29a, sun: 0xffd9b2, si: 2.3, h: 0xf6ebf0, hg: 0xb9b4c4, hi: 2.4, p: [-26, 18, 4], s: [-.55, .12, -1], g: 0x8e5836, n: 0xaab9d6, f: 0x6b8cc4, hz: 0xf8d8c8, cl: 0xffeee6, kc: 0xffeee6, km: .8, w: .16, l: .6, glow: .25, ex: 1.04 },
  night
};
root.THEMES = T;
// Changes every colour that is looked up as it is needed. The world and the players' clothes follow in world.js and cast.js.
root.useCourt = id => {
  root.COURT = T[id] ? id : 'lawn'; root.THEME = T[root.COURT];
  if (root.document) for (const [n, v] of Object.entries(root.THEME.ui)) document.documentElement.style.setProperty('--' + n.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), v);
};
let first = ''; try { first = (/[?&]court=(\w+)/.exec(root.location && root.location.search) || [])[1] || JSON.parse(root.localStorage.getItem('si.opt') || '{}').court; } catch { /* private window, or no page at all */ }
root.useCourt(first);
})(globalThis);
