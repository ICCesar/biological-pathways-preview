/* Screens for Biological Pathways: home, the board, results, challenge codes.
   Placing works two ways: tap a tile then tap a slot (the default), or drag a tile onto a slot. */
(function () {
  'use strict';
  var BP = window.BP, C = window.BP_CONTENT;
  var app = document.getElementById('app');
  var SVGNS = 'http://www.w3.org/2000/svg';
  var PATHWAY = 'krebs';
  // The rival, challenge links and racing a friend stay switched off until the core game is settled.
  var RIVALS = false;

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('bp.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('bp.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  var prefs = { level: store.get('level', 'intro'), hints: store.get('hints', true), name: store.get('name', ''), theme: store.get('theme', 'auto') };

  /* ---------- theme: follow the phone by default (light if it does not say), or light, or dark ---------- */
  var lightQuery = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    var t = prefs.theme === 'auto' ? (lightQuery && lightQuery.matches ? 'light' : 'dark') : prefs.theme;
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
  }
  if (lightQuery && lightQuery.addEventListener) lightQuery.addEventListener('change', function () { if (prefs.theme === 'auto') applyTheme(); });
  applyTheme();

  /* ---------- tiny DOM helpers ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function s(tag, attrs, kids) {
    var el = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function screen(kids) { stopClock(); app.innerHTML = ''; kids.forEach(function (k) { if (k) app.appendChild(k); }); app.scrollTop = 0; }
  function clock(ms) { var t = Math.floor(ms / 1000); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }

  /* ---------- home ---------- */
  function themeSwitch() {
    return h('div', { class: 'themes', role: 'group', 'aria-label': 'Theme' }, [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(function (t) {
      return h('button', { class: prefs.theme === t[0] ? 'on' : '', 'aria-pressed': String(prefs.theme === t[0]),
        onclick: function () { prefs.theme = t[0]; store.set('theme', t[0]); applyTheme(); home(); } }, [t[1]]);
    }));
  }

  function home(note) {
    var p = BP.pathway(PATHWAY);
    screen([
      h('header', { class: 'hero' }, [
        h('p', { class: 'tag', text: C.edition === 'preview' ? 'Free preview' : 'Prototype' }),
        h('h1', { text: 'Biological Pathways' }),
        h('p', { class: 'muted', text: RIVALS ? 'Race to rebuild the ' + p.name + ' before your rival does.' : 'Rebuild the ' + p.name + ' against the clock, then beat your best score.' })
      ]),
      note ? h('p', { class: 'note', text: note }) : null,
      h('section', { class: 'stack' }, [
        h('button', { class: 'btn primary', onclick: function () { menu('match'); } }, [RIVALS ? 'Quick match' : 'Timed run']),
        h('div', { class: 'row' }, [
          h('button', { class: 'btn stack', onclick: function () { menu('practice'); } }, ['Practice', h('span', { class: 'sub', text: 'No clock, pick your level' })]),
          RIVALS ? h('button', { class: 'btn stack', onclick: enterCode }, ['Enter a code', h('span', { class: 'sub', text: "Play a friend's run" })]) : null
        ])
      ]),
      themeSwitch(),
      h('p', { class: 'small muted footnote', text: 'Pathway: ' + p.name + ' (' + p.aka.join(', ') + '), ' + p.location.toLowerCase() + '.' })
    ]);
  }

  /* Timed run and Practice each open a settings screen, like the anatomy app's Quick match: pick a level, then go. */
  function menu(mode) {
    var timed = mode === 'match';
    var hints = h('label', { class: 'toggle' }, [
      h('input', { type: 'checkbox', checked: prefs.hints, onchange: function (e) { prefs.hints = e.target.checked; store.set('hints', prefs.hints); } }),
      h('span', { text: 'Show carbon counts on empty slots (Intro)' })
    ]);
    screen([
      h('h2', { class: 'screen-head', text: timed ? (RIVALS ? 'Quick match' : 'Timed run') : 'Practice' }),
      h('p', { class: 'muted', text: timed ? 'Every right piece scores 100, plus up to 100 more for speed. Wrong pieces cost 25. Beat your best on each level.' :
        'No clock and no score. Wrong pieces explain themselves, and the ones you missed are listed at the end.' }),
      h('div', { class: 'stack' }, BP.LEVELS.map(function (l) {
        var b = store.get(bestKey(l.id), null);
        return h('button', { class: 'btn stack level', disabled: !!l.soon, onclick: function () {
          prefs.level = l.id; store.set('level', l.id);
          play({ mode: mode, seed: BP.newSeed(), level: l.id });
        } }, [h('span', { class: 'level-name' }, [h('span', { class: 'chip-tag', text: l.tag }), ' ' + l.name]),
              h('span', { class: 'sub', text: l.soon ? 'Coming next' : l.blurb + (timed && b ? ' Best: ' + b.score + '.' : '') })]);
      })),
      hints,
      h('button', { class: 'btn quiet', onclick: function () { home(); } }, ['Back'])
    ]);
  }

  function bestKey(level) { return 'best.' + PATHWAY + '.' + level; }

  function enterCode() {
    var box = h('textarea', { placeholder: 'Paste the code or link your friend sent', 'aria-label': 'Challenge code' });
    var msg = h('p', { class: 'note' });
    screen([
      h('h2', { text: 'Enter a challenge' }),
      h('p', { class: 'muted', text: 'You play the same board your friend played, racing their recorded run.' }),
      box, msg,
      h('button', { class: 'btn primary', onclick: function () {
        var ch = BP.decodeChallenge(box.value);
        if (!ch) { msg.textContent = 'That code did not work. Check that the whole code was pasted.'; return; }
        startChallenge(ch);
      } }, ['Play it']),
      h('button', { class: 'btn quiet', onclick: function () { home(); } }, ['Back'])
    ]);
    box.focus();
  }
  function startChallenge(ch) {
    play({ mode: 'challenge', seed: ch.seed, level: ch.level, rival: { name: ch.name, events: ch.events },
           note: ch.sameVersion ? '' : 'This code is from an older version, so the board may differ a little.' });
  }

  /* ---------- the board ---------- */
  var ticker = null;
  function stopClock() { if (ticker) { clearInterval(ticker); ticker = null; } }

  // Ring geometry in a 420 x 400 viewBox: slots on an outer ring, arrows on an inner one.
  var CX = 210, CY = 200, RX = 150, RY = 150, RA = 84, RL = 56, SW = 108, SH = 36;
  function angle(i) { return (-135 + 45 * i) * Math.PI / 180; }
  function slotXY(i) { return [CX + RX * Math.cos(angle(i)), CY + RY * Math.sin(angle(i))]; }
  function onCircle(r, a) { return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }
  function arcPath(i) {
    var a = onCircle(RA, angle(i) + 0.2), b = onCircle(RA, angle(i + 1) - 0.2);
    return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'A' + RA + ' ' + RA + ' 0 0 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
  }

  function play(opts) {
    var p = BP.pathway(PATHWAY);
    var round = BP.makeRound(PATHWAY, opts.level, opts.seed);
    var timed = opts.mode !== 'practice';
    var st = {
      placed: {},            // target id -> tile id
      used: {},              // tile id -> true once placed
      selected: null,
      events: [],
      started: performance.now(),
      lastRight: performance.now(),
      current: 0,            // mid level: which target is lit
      done: false,
      missed: {}
    };
    var rival = !timed || !RIVALS ? null : (opts.rival || { name: 'Rival', events: BP.botEvents(opts.seed, round.targets.length) });
    var pieces = round.targets.length;

    /* top bar */
    var you = h('div', { class: 'score you' }, [h('span', { class: 'who', text: 'You' }), h('b', { text: '0' })]);
    var time = h('div', { class: 'clock', text: timed ? '0:00' : 'Practice' });
    var best = store.get(bestKey(round.level), null);
    var them = rival ? h('div', { class: 'score them' }, [h('span', { class: 'who', text: rival.name }), h('b', { text: '0' })]) :
      timed ? h('div', { class: 'score them best' }, [h('span', { class: 'who', text: 'Best' }), h('b', { text: best ? String(best.score) : '-' })]) :
      h('div', { class: 'score them' }, [h('span', { class: 'who', text: 'Mistakes' }), h('b', { text: '0' })]);
    var youBar = h('i'), themBar = h('i');
    var bars = rival ? h('div', { class: 'bars', 'aria-hidden': 'true' }, [h('div', { class: 'bar you' }, [youBar]), h('div', { class: 'bar them' }, [themBar])]) : null;

    /* board */
    var svg = s('svg', { viewBox: '0 0 420 400', class: 'board', role: 'img', 'aria-label': p.name + ' board' });
    var defs = s('defs', {}, [
      s('marker', { id: 'arr', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto-start-reverse' }, [s('path', { d: 'M0 0L10 5L0 10z', class: 'arrowhead' })]),
      s('marker', { id: 'arr-lit', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto-start-reverse' }, [s('path', { d: 'M0 0L10 5L0 10z', class: 'arrowhead lit' })])
    ]);
    svg.appendChild(defs);
    var arrows = [], labels = [], slots = {};
    p.steps.forEach(function (step, i) {
      var g = s('g', { class: 'arrow', 'data-step': step.n });
      var path = s('path', { d: arcPath(i), 'marker-end': 'url(#arr)' });
      var hit = s('path', { d: arcPath(i), class: 'hit' });
      var mid = onCircle(RL, (angle(i) + angle(i + 1)) / 2);
      var lab = s('text', { x: mid[0].toFixed(1), 'data-y': mid[1].toFixed(1), 'text-anchor': 'middle', class: 'arrow-label' });
      g.appendChild(hit); g.appendChild(path); g.appendChild(lab);
      svg.appendChild(g);
      arrows.push(g); labels.push(lab);
    });
    var center = s('text', { x: CX, y: CY + 6, 'text-anchor': 'middle', class: 'center' }, ['0 / ' + pieces]);
    svg.appendChild(center);
    p.compounds.forEach(function (c, i) {
      var xy = slotXY(i);
      var g = s('g', { class: 'slot', tabindex: round.level === 'intro' ? '0' : null, role: round.level === 'intro' ? 'button' : null });
      if (round.level === 'intro') g.setAttribute('data-target', 'slot-' + c.id);
      var r = s('rect', { x: (xy[0] - SW / 2).toFixed(1), y: (xy[1] - SH / 2).toFixed(1), width: SW, height: SH, rx: 9 });
      var t = s('text', { x: xy[0].toFixed(1), y: (xy[1] + 5).toFixed(1), 'text-anchor': 'middle' });
      g.appendChild(r); g.appendChild(t);
      svg.appendChild(g);
      slots[c.id] = { g: g, text: t, compound: c };
    });

    var feedback = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    var prompt = h('p', { class: 'prompt' });
    var tray = h('div', { class: 'tray' + (round.level === 'mid' ? ' two' : '') });

    function tileEl(tile) {
      var b = h('button', { class: 'tile', 'data-tile': tile.id, type: 'button' }, [tile.label]);
      bindTile(b, tile);
      return b;
    }
    round.tray.forEach(function (tile) { tray.appendChild(tileEl(tile)); });

    function paint() {
      p.compounds.forEach(function (c) {
        var sl = slots[c.id], filled = round.level === 'mid' || st.placed['slot-' + c.id];
        sl.g.classList.toggle('filled', !!filled);
        sl.g.classList.toggle('long', c.name.length > 13);
        sl.text.textContent = filled ? c.name : (prefs.hints ? c.carbons + 'C' : '?');
        sl.g.setAttribute('aria-label', filled ? c.name : 'Empty slot' + (prefs.hints ? ', ' + c.carbons + ' carbons' : ''));
      });
      p.steps.forEach(function (step, i) {
        var g = arrows[i], lab = labels[i], lit = false, text = '';
        if (round.level === 'intro') {
          lit = !!st.placed['slot-' + step.to];
          text = step.n === 1 ? 'Acetyl-CoA in' : (lit ? step.released.join(' + ') : '');
        } else {
          var placedHere = st.placed['step-' + step.n];
          lit = !!placedHere;
          text = placedHere ? step.enzyme.short : (step.n === 1 ? 'Acetyl-CoA in' : '');
          var isNow = !st.done && round.targets[st.current] && round.targets[st.current].step.n === step.n;
          g.classList.toggle('now', isNow);
          if (isNow) g.setAttribute('data-target', 'step-' + step.n); else g.removeAttribute('data-target');
        }
        g.classList.toggle('lit', lit);
        g.querySelector('path:not(.hit)').setAttribute('marker-end', lit || g.classList.contains('now') ? 'url(#arr-lit)' : 'url(#arr)');
        setLines(lab, text ? text.split(' + ').map(function (w, k) { return (k ? '+ ' : '') + w; }) : []);
      });
      var right = Object.keys(st.placed).length;
      center.textContent = right + ' / ' + pieces;
      tray.querySelectorAll('.tile').forEach(function (b) {
        var id = b.getAttribute('data-tile');
        b.classList.toggle('used', !!st.used[id]);
        b.disabled = !!st.used[id];
        b.classList.toggle('selected', st.selected === id);
        b.setAttribute('aria-pressed', String(st.selected === id));
      });
      if (round.level === 'mid' && !st.done) {
        var tg = round.targets[st.current].step;
        prompt.textContent = 'Which enzyme turns ' + BP.compound(p, tg.from).name + ' into ' + BP.compound(p, tg.to).name + '?';
      } else if (round.level === 'intro' && !st.done) {
        prompt.textContent = st.selected ? 'Now tap the slot where it goes.' : 'Tap a tile, then tap its slot. Or drag it.';
      }
    }

    // one line per released molecule, stacked around the label's point
    function setLines(el, lines) {
      while (el.firstChild) el.removeChild(el.firstChild);
      var x = el.getAttribute('x'), y0 = +el.getAttribute('data-y');
      lines.forEach(function (line, k) {
        el.appendChild(s('tspan', { x: x, y: (y0 + 4 + 13 * (k - (lines.length - 1) / 2)).toFixed(1) }, [line]));
      });
    }

    function score() { return BP.total(st.events, pieces); }

    function attempt(targetId, tileId) {
      if (st.done || st.used[tileId] || st.placed[targetId]) return;
      var now = performance.now(), res = BP.check(round, targetId, tileId);
      st.events.push([res.ok ? 1 : 0, Math.round(now - st.lastRight)]);
      if (res.ok) {
        st.lastRight = now;
        st.placed[targetId] = tileId;
        st.used[tileId] = true;
        st.selected = null;
        var tile = round.tray.filter(function (t) { return t.id === tileId; })[0];
        if (round.level === 'mid') {
          var stp = round.targets[st.current].step;
          feedback.className = 'feedback good';
          feedback.textContent = tile.label + (stp.released.length ? ': releases ' + stp.released.join(' + ') + '.' : '.');
          st.current++;
        } else {
          var stepIn = p.steps.filter(function (x) { return x.to === tileId; })[0];
          feedback.className = 'feedback good';
          feedback.textContent = tile.label + (stepIn.released.length ? ' locks in. That step releases ' + stepIn.released.join(' + ') + '.' : ' locks in.');
        }
        flash(targetId, 'ok');
      } else {
        st.missed[tileId] = true;
        feedback.className = 'feedback bad';
        feedback.textContent = res.feedback + (timed ? ' (' + BP.WRONG + ')' : '');
        flash(targetId, 'no');
        var b = tray.querySelector('[data-tile="' + tileId + '"]');
        if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
        if (round.level === 'intro') st.selected = null;
      }
      paint();
      tick();
      if (Object.keys(st.placed).length === pieces) finish();
    }

    function flash(targetId, kind) {
      var el = svg.querySelector('[data-target="' + targetId + '"]') ||
               (targetId.indexOf('step-') === 0 ? svg.querySelector('[data-step="' + targetId.slice(5) + '"]') : null);
      if (!el) return;
      el.classList.remove('flash-ok', 'flash-no'); void el.getBoundingClientRect();
      el.classList.add('flash-' + kind);
    }

    /* tap then tap, or drag */
    function bindTile(b, tile) {
      var start = null, ghost = null;
      b.addEventListener('pointerdown', function (e) {
        if (st.done || st.used[tile.id]) return;
        start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      });
      b.addEventListener('pointermove', function (e) {
        if (!start || e.pointerId !== start.id) return;
        if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
          try { b.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
          ghost = h('div', { class: 'ghost', text: tile.label });
          document.body.appendChild(ghost);
          b.classList.add('dragging');
        }
        if (ghost) {
          e.preventDefault();
          ghost.style.left = e.clientX + 'px';
          ghost.style.top = e.clientY + 'px';
          svg.querySelectorAll('.over').forEach(function (x) { x.classList.remove('over'); });
          var under = targetAt(e.clientX, e.clientY);
          if (under) under.classList.add('over');
        }
      });
      function end(e, cancelled) {
        if (!start) return;
        var wasDrag = !!ghost;
        if (ghost) { ghost.remove(); ghost = null; b.classList.remove('dragging'); }
        svg.querySelectorAll('.over').forEach(function (x) { x.classList.remove('over'); });
        start = null;
        if (cancelled) return;
        if (wasDrag) {
          var under = targetAt(e.clientX, e.clientY);
          if (under) attempt(under.getAttribute('data-target'), tile.id);
          b.dataset.dragged = '1';
        }
      }
      b.addEventListener('pointerup', function (e) { end(e, false); });
      b.addEventListener('pointercancel', function (e) { end(e, true); });
      b.addEventListener('click', function () {
        if (b.dataset.dragged) { delete b.dataset.dragged; return; }
        if (st.done || st.used[tile.id]) return;
        if (round.level === 'mid') { attempt(round.targets[st.current].id, tile.id); return; }   // one lit arrow: a tap answers
        st.selected = st.selected === tile.id ? null : tile.id;
        paint();
      });
    }
    function targetAt(x, y) {
      var el = document.elementFromPoint(x, y);
      return el && el.closest ? el.closest('[data-target]') : null;
    }
    svg.addEventListener('click', function (e) {
      var t = e.target.closest('[data-target]');
      if (!t || !st.selected) return;
      attempt(t.getAttribute('data-target'), st.selected);
    });
    svg.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-target]') && st.selected) {
        e.preventDefault();
        attempt(e.target.closest('[data-target]').getAttribute('data-target'), st.selected);
      }
    });

    /* clock and the rival's live progress */
    function rivalAt(ms) {
      var t = 0, evs = [];
      for (var i = 0; i < rival.events.length; i++) { t += rival.events[i][1]; if (t > ms) break; evs.push(rival.events[i]); }
      var right = evs.filter(function (e) { return e[0]; }).length;
      return { score: BP.total(evs, pieces), right: right };
    }
    function tick() {
      var ms = st.done ? BP.elapsed(st.events) : performance.now() - st.started;
      if (timed) time.textContent = clock(ms);
      you.querySelector('b').textContent = timed ? score() : '';
      if (!timed) {
        you.querySelector('b').textContent = Object.keys(st.placed).length + '/' + pieces;
        them.querySelector('b').textContent = st.events.filter(function (e) { return !e[0]; }).length;
      }
      if (rival) {
        var r = rivalAt(ms);
        them.querySelector('b').textContent = r.score;
        themBar.style.width = (100 * r.right / pieces) + '%';
        youBar.style.width = (100 * Object.keys(st.placed).length / pieces) + '%';
      }
    }

    function finish() {
      st.done = true;
      stopClock();
      paint();
      setTimeout(function () { results(opts, round, st.events, rival, st.missed); }, 900);
    }

    screen([
      h('div', { class: 'topbar' }, [you, time, them]),
      bars,
      opts.note ? h('p', { class: 'note', text: opts.note }) : null,
      h('div', { class: 'board-wrap ' + round.level }, [svg]),
      prompt,
      feedback,
      tray,
      h('button', { class: 'btn quiet', onclick: function () { home(); } }, [timed ? (RIVALS ? 'Quit match' : 'Quit run') : 'Done practicing'])
    ]);
    paint();
    tick();
    if (timed) ticker = setInterval(tick, 200);
  }

  /* ---------- results ---------- */
  function results(opts, round, events, rival, missed) {
    var p = BP.pathway(PATHWAY), pieces = round.targets.length;
    var mine = BP.total(events, pieces), myTime = BP.elapsed(events);
    var wrong = events.filter(function (e) { return !e[0]; }).length;
    var head, verdict = null;
    if (rival) {
      var theirs = BP.total(rival.events, pieces), theirTime = BP.elapsed(rival.events);
      var win = mine > theirs || (mine === theirs && myTime <= theirTime);
      head = win ? 'You win' : rival.name + ' wins';
      verdict = h('div', { class: 'versus' }, [
        h('div', { class: 'side you' + (win ? ' won' : '') }, [h('span', { text: 'You' }), h('b', { text: String(mine) }), h('span', { class: 'small muted', text: clock(myTime) })]),
        h('div', { class: 'side them' + (win ? '' : ' won') }, [h('span', { text: rival.name }), h('b', { text: String(theirs) }), h('span', { class: 'small muted', text: clock(theirTime) })])
      ]);
    } else {
      head = wrong === 0 ? 'Clean round' : 'Round complete';
      if (opts.mode === 'match') {
        var prev = store.get(bestKey(round.level), null);
        if (!prev || mine > prev.score || (mine === prev.score && myTime < prev.ms)) {
          store.set(bestKey(round.level), { score: mine, ms: myTime });
          head = prev ? 'New best' : head;
        }
        verdict = h('div', { class: 'versus' }, [
          h('div', { class: 'side you won' }, [h('span', { text: 'Score' }), h('b', { text: String(mine) }), h('span', { class: 'small muted', text: clock(myTime) })]),
          h('div', { class: 'side' }, [h('span', { text: 'Previous best' }), h('b', { text: prev ? String(prev.score) : '-' }), h('span', { class: 'small muted', text: prev ? clock(prev.ms) : 'first run' })])
        ]);
      }
    }
    var missedNames = Object.keys(missed).map(function (id) {
      var t = round.tray.filter(function (x) { return x.id === id; })[0];
      return t ? t.label : id;
    });
    var totals = Object.keys(p.totals).map(function (k) { return p.totals[k] + ' ' + k; }).join(', ');
    var share = null;
    if (opts.mode === 'match' && RIVALS) {
      var nameBox = h('input', { value: prefs.name, maxlength: '24', placeholder: 'Your name', 'aria-label': 'Your name' });
      var out = h('textarea', { readonly: true, 'aria-label': 'Challenge link' });
      var msg = h('p', { class: 'note' });
      var make = function () {
        prefs.name = nameBox.value.trim(); store.set('name', prefs.name);
        var code = BP.encodeChallenge({ seed: opts.seed, pathway: PATHWAY, level: round.level, name: prefs.name || 'A friend', events: events });
        out.value = location.href.split('#')[0] + '#c=' + code;
        return out.value;
      };
      nameBox.addEventListener('input', make);
      make();
      share = h('div', { class: 'card' }, [
        h('b', { text: 'Challenge a friend' }),
        h('p', { class: 'small muted', text: 'Send this link. Your friend races your exact run on the same board.' }),
        nameBox, out, msg,
        h('button', { class: 'btn', onclick: function () {
          var link = make();
          if (navigator.share) { navigator.share({ title: 'Biological Pathways challenge', text: 'Beat my ' + p.name + ' run', url: link }).catch(function () {}); return; }
          if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { msg.textContent = 'Link copied.'; });
          else { out.select(); msg.textContent = 'Select the link and copy it.'; }
        } }, ['Share link'])
      ]);
    }
    screen([
      h('h1', { class: 'result-head', text: head }),
      verdict,
      rival ? null : h('p', { class: 'muted', text: wrong + (wrong === 1 ? ' mistake' : ' mistakes') + ' in ' + clock(myTime) + '.' }),
      h('div', { class: 'card' }, [
        h('b', { text: 'Per turn of the cycle' }),
        h('p', { text: totals + '.' }),
        h('p', { class: 'small muted', text: p.totalsNote })
      ]),
      missedNames.length ? h('div', { class: 'card' }, [h('b', { text: 'Worth another look' }), h('p', { text: missedNames.join(', ') })]) : null,
      h('button', { class: 'btn primary', onclick: function () {
        play({ mode: opts.mode === 'practice' ? 'practice' : 'match', seed: BP.newSeed(), level: round.level });
      } }, [opts.mode === 'practice' ? 'Practice again' : 'Play again']),
      share,
      h('button', { class: 'btn', onclick: function () { menu(opts.mode === 'practice' ? 'practice' : 'match'); } }, ['Change level']),
      h('button', { class: 'btn quiet', onclick: function () { home(); } }, ['Home'])
    ]);
  }

  /* ---------- start: a challenge link opens straight into the race ---------- */
  var m = location.hash.match(/c=(BP1\.[A-Za-z0-9_-]+)/);
  if (m && RIVALS) {
    var ch = BP.decodeChallenge(m[1]);
    history.replaceState(null, '', location.pathname + location.search);
    if (ch) startChallenge(ch); else home('That challenge link did not work.');
  } else {
    home();
  }
})();
