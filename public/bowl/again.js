// again.js: a throw again, slowly and from beside the pins. Used by the game on the TV and by the test on the phone. Each draws it with its own ball and pins; this says which moment to show, from where, and how it sounds.
(function (root) {
'use strict';
const { min, max, abs, tan, atan, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), H = BOWL.HEAD;
// path: the ball's way down the lane. r: what happened to the pins. Times are seconds since the ball left the hand.
root.BOWLAGAIN = function (path, r) {
  const hit = path.length / 60, falls = r.hits.filter(k => k[2] === 'pin' || k[2] === 'ball').map(k => k[0]), end = hit + clamp((falls.length ? max(...falls) : .5) + .2, .75, min(1.5, max(.8, r.frames.length / 60))), w = REPLAY.warp([[hit - .4, .6], [hit - .05, .24], [hit + .25, .19], [hit + .6, .3], [end, .6]], 3, 3.7), side = (r.at || 0) > 0 ? -1 : 1;
  return { ...w, hit, side,
    // The camera glides forward beside the lane, low, just ahead of the pins. aspect: how wide the picture is for its height.
    view(u, aspect) { const k = clamp(u / w.len, 0, 1), e = k * k * (3 - 2 * k), slim = aspect < 1 ? 1 : 0, across = v => 2 * atan(v / aspect) * 180 / PI; return { eye: [side * lerp(.92, .5, e), lerp(.5, .72, e) + slim * .12, -H + lerp(2.35, 1.5, e) + slim * .35], at: [side * lerp(.02, -.06, e), lerp(.17, .12, e), -H - lerp(.3, .5, e)], fov: max(30, across(slim ? lerp(.3, .4, e) : lerp(.34, .42, e))) }; },
    // The same knocks, stretched and softer, from the moment the ball arrives.
    sound() { const at = w.when(hit); return { ...r, hits: r.hits.map(([t, v, ...q]) => [w.when(hit + t) - at, v * .62, ...q]).filter(q => q[0] < w.len - at) }; } };
};
})(globalThis);
