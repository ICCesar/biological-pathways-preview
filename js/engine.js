/* Game rules for Biological Pathways: rounds, checking a placement, scoring, the computer rival, challenge codes.
   No screen code lives here, so the rules can be tested on their own (test/engine-test.mjs). */
(function (root) {
  'use strict';
  var BP = root.BP = root.BP || {};
  var C = root.BP_CONTENT;

  /* ---------- seeded random numbers (same seed, same round) ---------- */
  BP.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  BP.shuffle = shuffle;
  BP.newSeed = function () { return Math.floor(Math.random() * 2147483647) + 1; };

  BP.pathway = function (id) {
    return C.pathways.filter(function (p) { return p.id === id; })[0] || C.pathways[0];
  };
  function compound(p, id) {
    return p.compounds.filter(function (c) { return c.id === id; })[0] ||
           p.decoys.compounds.filter(function (c) { return c.id === id; })[0];
  }
  BP.compound = compound;

  /* ---------- levels ---------- */
  BP.LEVELS = [
    { id: 'intro', name: 'Krebs cycle', tag: 'Intro', blurb: 'Place the 8 intermediates on the ring.' },
    { id: 'mid', name: 'Krebs cycle enzymes', tag: 'Mid', blurb: 'An arrow lights up. Pick the enzyme that drives it.' },
    { id: 'advanced', name: 'Krebs cycle regulation', tag: 'Advanced', blurb: 'What speeds it up, what slows it down, what poisons it.', soon: true }
  ];
  BP.DECOYS = { intro: 3, mid: 2 };

  /* A round is the board's targets plus the tray of tiles.
     intro: one target per compound slot, placed in any order.
     mid: one target per step, asked in cycle order from a seeded starting step. */
  BP.makeRound = function (pathwayId, level, seed) {
    var p = BP.pathway(pathwayId), rand = BP.rng(seed), targets, tiles;
    if (level === 'mid') {
      var start = Math.floor(rand() * p.steps.length);
      targets = p.steps.map(function (s, i) {
        var st = p.steps[(start + i) % p.steps.length];
        return { id: 'step-' + st.n, answer: st.enzyme.id, step: st };
      });
      tiles = p.steps.map(function (s) { return { id: s.enzyme.id, label: s.enzyme.name, short: s.enzyme.short }; })
        .concat(shuffle(p.decoys.enzymes, rand).slice(0, BP.DECOYS.mid).map(function (e) {
          return { id: e.id, label: e.name, short: e.short, decoy: true };
        }));
    } else {
      targets = p.compounds.map(function (c) { return { id: 'slot-' + c.id, answer: c.id, compound: c }; });
      tiles = p.compounds.map(function (c) { return { id: c.id, label: c.name, carbons: c.carbons }; })
        .concat(shuffle(p.decoys.compounds, rand).slice(0, BP.DECOYS.intro).map(function (c) {
          return { id: c.id, label: c.name, carbons: c.carbons, decoy: true };
        }));
    }
    return { pathway: p.id, level: level === 'mid' ? 'mid' : 'intro', seed: seed, targets: targets, tray: shuffle(tiles, rand) };
  };

  /* ---------- checking a placement, with one line of feedback when it is wrong ---------- */
  function stepInto(p, compoundId) { return p.steps.filter(function (s) { return s.to === compoundId; })[0]; }
  function stepByEnzyme(p, enzymeId) { return p.steps.filter(function (s) { return s.enzyme.id === enzymeId; })[0]; }
  function nameOf(p, id) { var c = compound(p, id); return c ? c.name : id; }

  BP.check = function (round, targetId, tileId) {
    var p = BP.pathway(round.pathway);
    var t = round.targets.filter(function (x) { return x.id === targetId; })[0];
    if (!t) return { ok: false, feedback: '' };
    if (t.answer === tileId) return { ok: true, feedback: '' };
    if (round.level === 'mid') {
      var decoy = p.decoys.enzymes.filter(function (e) { return e.id === tileId; })[0];
      if (decoy) return { ok: false, feedback: decoy.why };
      var s = stepByEnzyme(p, tileId);
      return { ok: false, feedback: s.enzyme.name + ' turns ' + nameOf(p, s.from) + ' into ' + nameOf(p, s.to) + ', not this step.' };
    }
    var dc = p.decoys.compounds.filter(function (c) { return c.id === tileId; })[0];
    if (dc) return { ok: false, feedback: dc.why };
    var placed = compound(p, tileId), want = t.compound;
    if (placed.carbons !== want.carbons) {
      return { ok: false, feedback: placed.name + ' has ' + placed.carbons + ' carbons. This slot holds a ' + want.carbons + '-carbon compound.' };
    }
    return { ok: false, feedback: 'Right carbon count, wrong place. This slot comes right after ' + nameOf(p, stepInto(p, want.id).from) +
                                  ', and ' + placed.name + ' comes right after ' + nameOf(p, stepInto(p, placed.id).from) + '.' };
  };

  /* ---------- scoring ---------- */
  // A right placement earns 100 plus up to 100 for speed (full bonus at once, none after PIECE_MS).
  // A wrong one costs 25. A round with no wrong placements earns a clean-round bonus.
  BP.PIECE_MS = 8000;
  BP.WRONG = -25;
  BP.CLEAN_BONUS = 200;
  BP.pieceScore = function (ok, ms) {
    if (!ok) return BP.WRONG;
    return 100 + Math.round(100 * Math.max(0, 1 - ms / BP.PIECE_MS));
  };
  // events: [[ok (1 or 0), ms since the last right placement or the start]]
  BP.total = function (events, pieces) {
    var sum = 0, wrong = 0, right = 0;
    events.forEach(function (e) { sum += BP.pieceScore(e[0], e[1]); if (e[0]) right++; else wrong++; });
    if (right >= pieces && wrong === 0) sum += BP.CLEAN_BONUS;
    return sum;
  };
  BP.elapsed = function (events) {
    return events.reduce(function (t, e) { return t + e[1]; }, 0);
  };

  /* ---------- computer rival ---------- */
  // Each try is right about 80% of the time and takes 1.8 to 5.2 seconds.
  BP.botEvents = function (seed, pieces) {
    var rand = BP.rng(seed ^ 0x5bd1e995), out = [], right = 0;
    while (right < pieces) {
      var ok = rand() < 0.8 ? 1 : 0;
      out.push([ok, Math.round(1800 + rand() * 3400)]);
      if (ok) right++;
    }
    return out;
  };

  /* ---------- challenge codes: a finished round packed into text ---------- */
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64decode(code) {
    code = code.replace(/-/g, '+').replace(/_/g, '/');
    while (code.length % 4) code += '=';
    var bin = atob(code), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  BP.encodeChallenge = function (ch) {
    return 'BP1.' + b64encode(JSON.stringify({ v: C.version, s: ch.seed, p: ch.pathway, l: ch.level, n: ch.name, e: ch.events }));
  };
  BP.decodeChallenge = function (text) {
    try {
      var m = String(text).trim().match(/BP1\.([A-Za-z0-9_-]+)/);
      if (!m) return null;
      var o = JSON.parse(b64decode(m[1]));
      if (!o.s || !Array.isArray(o.e)) return null;
      return {
        seed: o.s, pathway: String(o.p || 'krebs'), level: o.l === 'mid' ? 'mid' : 'intro',
        name: String(o.n || 'A friend').slice(0, 24),
        events: o.e.slice(0, 200).map(function (e) { return [e[0] ? 1 : 0, Math.max(0, Math.min(600000, +e[1] || 0))]; }),
        sameVersion: o.v === C.version
      };
    } catch (err) { return null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
