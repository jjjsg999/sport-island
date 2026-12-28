// think.js: the caddie and the computer players think here, beside the game, so that the picture never stops while they do.
importScripts('flight.js', 'holes.js', 'brain.js');
onmessage = e => { const { id, hole, x, z, skill, seed, bag } = e.data, h = holeFor(hole); let s = seed | 1; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647; rand(); postMessage({ id, m: CADDY.think({ hole: h, x, z, wind: h.wind, rand, skill, bag }) }); };
