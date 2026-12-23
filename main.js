// Fivelit's web page. Plain JavaScript, no libraries, nothing loaded or sent.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Tilo's eyes turn to a point on the screen (as in app/lib/tilo/tilo.dart).
  function look(svg, x, y) {
    var box = svg.getBoundingClientRect(), view = svg.viewBox.baseVal;
    if (!box.width || box.bottom < 0 || box.top > innerHeight) return;
    var k = box.width / view.width;
    $$('.pupil', svg).forEach(function (p) {
      var dx = (x - box.left) / k + view.x - p.dataset.x, dy = (y - box.top) / k + view.y - p.dataset.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1, r = 4.72 * Math.min(1, d / 12);
      p.setAttribute('transform', 'translate(' + (dx / d * r).toFixed(2) + ' ' + (dy / d * r).toFixed(2) + ')');
    });
  }
  var watchers = $$('.hello, .top .tilo, .slot, .walker');
  if (watchers.length && !still) {
    addEventListener('pointermove', function (e) { watchers.forEach(function (t) { look(t, e.clientX, e.clientY); }); }, { passive: true });
  }

  // The day's picture: each step that scrolls into view lights a layer.
  var steps = $$('.step h3');
  if (steps.length) {
    var layers = $$('#day .layer'), tiles = $$('#day .tiles li'), lit = -1, waiting = false;
    var paint = function () {
      waiting = false;
      var line = innerHeight * (innerWidth <= 860 ? 0.86 : 0.6), n = 0;
      steps.forEach(function (h) { if (h.getBoundingClientRect().top < line) n++; });
      if (n === lit) return;
      lit = n;
      layers.forEach(function (l, i) { l.classList.toggle('lit', i < n); });
      tiles.forEach(function (t, i) { t.classList.toggle('lit', i < n); t.classList.toggle('next', i === n); });
    };
    var ask = function () { if (!waiting) { waiting = true; requestAnimationFrame(paint); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    paint();
  }

  // The six boards: show or hide the answer.
  $$('.show').forEach(function (b) {
    var name = function () { b.setAttribute('aria-label', b.textContent + ': ' + b.dataset.name); };
    b.hidden = false;
    name();
    b.addEventListener('click', function () {
      b.textContent = b.parentNode.classList.toggle('solved') ? 'Hide the answer' : 'Show it solved';
      name();
    });
  });

  // Poke Tilo: each poke is another hat, and something to say.
  var poke = $('#poke');
  if (poke) {
    var HATS = [
      ['keeper', 'One lantern in every row. This one is mine.'],
      ['gull', 'I took one small chip. Just the one.'],
      ['cat', 'Three cats, one spaceship. My turn to drive.'],
      ['gran', 'Gran let me have a go on the decks.'],
      ['horns', 'King of the ridge. Mind the horns.'],
      ['leaf', 'A leaf and a stone. Never three alike in a row.'],
      ['', 'That\'s every hat I own. Again?']
    ];
    var pokes = 0;
    poke.disabled = false;
    poke.addEventListener('click', function () {
      var hat = HATS[pokes++ % HATS.length];
      $('#perch').dataset.hat = hat[0];
      $('#bubble').textContent = hat[1];
      poke.classList.remove('boing');
      void poke.offsetWidth;
      poke.classList.add('boing');
    });
  }

  // The market: a stall's shutter rolls up, and lights a bulb over the street.
  var stalls = $$('.stall');
  if (stalls.length) {
    var SAYS = ['Six stalls, all shut. Somebody is in there.', 'One stall open. Five to go.', 'Two open. That smells like chips.', 'Three open. Half the street is up.', 'Four open. The lights are coming on.', 'Five open. One more knock.', 'The whole street is open. Have a look round. No rush.'];
    stalls.forEach(function (stall) {
      var b = $('.shutter', stall);
      b.addEventListener('click', function () {
        b.setAttribute('aria-expanded', stall.classList.toggle('open'));
        var n = $$('.stall.open').length;
        $$('.festoon li').forEach(function (l, i) { l.classList.toggle('on', i < n); });
        $('#mkt-say').textContent = SAYS[n];
      });
    });
  }

  // Journey: Tilo walks the road as the page scrolls. A stretch of road is one
  // curve, (x0,0) (x0,.5) (x1,.5) (x1,1), so its x can be worked out from its y.
  var road = $('#road');
  if (road) {
    var stops = $$('.stop', road), walker = $('#walker'), busy = false, rest = 0, was = null;
    var walk = function () {
      busy = false;
      var box = road.getBoundingClientRect(), line = still ? -1 : innerHeight * 0.58, x = 0, y = 0, near = 1e6;
      if (was !== null && (box.top > innerHeight * 1.5 || box.bottom < -innerHeight * 0.5)) return;
      var boxes = stops.map(function (s) { return s.getBoundingClientRect(); });
      stops.forEach(function (s, i) {
        var b = boxes[i], way = $('.way', s), t = Math.max(0, Math.min(1, (line - b.top) / b.height));
        $('.stone', s).classList.toggle('past', still || b.top <= line);
        if (way) way.nextElementSibling.style.setProperty('--t', still ? 1 : t.toFixed(4));
        // Tilo is on the last stretch begun, and stops at the last stone.
        if (i && b.top > line) return;
        if (!way) { var end = $('.stone', s).getBoundingClientRect(); x = end.left + end.width / 2; y = b.top; return; }
        var u = 0, v = 1, m = 0.5, k;
        for (k = 0; k < 14; k++) { m = (u + v) / 2; if (1.5 * m * (1 - m) + m * m * m < t) u = m; else v = m; }
        if (!t) m = 0;
        var w = way.getBoundingClientRect(), right = i % 2 ? -1 : 1, e = 3 * m * m - 2 * m * m * m;
        x = w.left + w.width * (right > 0 ? 0.15 + 0.7 * e : 0.85 - 0.7 * e);
        y = b.top + b.height * t;
      });
      // Standing on the stone or the road, not in it.
      var wide = walker.getBoundingClientRect().width, disc = $('.stone', stops[0]).offsetWidth / 2;
      boxes.forEach(function (b) { near = Math.min(near, Math.abs(b.top - y)); });
      y -= disc * Math.max(0, 1 - near / disc / 2);
      var to = (x - box.left - wide / 2).toFixed(1) + 'px, ' + (y - box.top - wide * 0.94).toFixed(1) + 'px';
      if (to !== was) {
        walker.style.transform = 'translate(' + to + ')';
        if (was !== null && !still) {
          walker.classList.add('going');
          clearTimeout(rest);
          rest = setTimeout(function () { walker.classList.remove('going'); }, 180);
        }
        was = to;
      }
    };
    var stroll = function () { if (!busy) { busy = true; requestAnimationFrame(walk); } };
    addEventListener('scroll', stroll, { passive: true });
    addEventListener('resize', stroll);
    $$('.parcel', road).forEach(function (p) { p.addEventListener('toggle', stroll); });
    $$('.roads input').forEach(function (r) {
      r.addEventListener('change', function () {
        $$('.r-name').forEach(function (n) { n.textContent = r.dataset.name; });
        $$('.r-avatar').forEach(function (n) { n.textContent = r.dataset.avatar; });
        $$('.r-frame').forEach(function (n) { n.textContent = r.dataset.frame; });
        $$('.r-icon use').forEach(function (u) { u.setAttribute('href', '#i-' + r.value); });
      });
    });
    var chosen = $('.roads input:checked');
    if (chosen) chosen.dispatchEvent(new Event('change'));
    walk();
  }

  // The streak: three matches relight Thursday (StreakRules in the app).
  var match = $('#match');
  if (match) {
    var struck = 0, thursday = $('.string .out');
    match.addEventListener('click', function () {
      struck = (struck + 1) % 4;
      var lit = struck === 3;
      $('#relight').style.setProperty('--heat', struck / 3);
      $('#relight').classList.toggle('lit', lit);
      thursday.classList.toggle('on', lit);
      $('.what', thursday).textContent = lit ? 'won back' : 'missed';
      $('#run').textContent = lit ? 4 : 0;
      match.textContent = lit ? 'Blow it out' : struck ? 'Strike another' : 'Strike a match';
      $('#match-say').textContent = ['It\'s Friday, and Thursday was missed. Three matches relight it.', 'One match. It caught. Two more.', 'Two matches. Nearly there.', 'The light is back. The streak carries on at 4, and today can make it 5.'][struck];
    });
  }

  // The widget, by the app's own rules (app/lib/widget/widget_look.dart), for a
  // streak of 12. It opens at the visitor's own hour, which stays on the page.
  var hour = $('#hour');
  if (hour) {
    var wid = $('#widget'), lamps = $$('.lamps button'), solved = 2;
    var each = function (s, text) { $$(s, wid).forEach(function (t) { t.textContent = text; }); };
    var tell = function () {
      var h = +hour.value, left = solved ? 5 - solved + ' left today' : '5 to light today', clock = (h < 10 ? '0' : '') + h + ':00';
      var look = solved === 5 ? ['done', 13, 'All five lit', '13 days in a row']
        : h < 17 ? ['morning', 12, left, 'Keep your 12 going']
        : h < 21 ? ['evening', 12, 'Your light is waiting', left]
        : ['late', 12, 'Still time tonight', left];
      wid.dataset.mood = look[0];
      wid.classList.toggle('dark', h >= 19);
      wid.style.setProperty('--p', (h - 5) / 18);
      each('.w-num', look[1]);
      each('.w-line', look[2]);
      each('.w-detail', look[3]);
      each('.w-clock', clock);
      $('#clock').textContent = clock;
      hour.setAttribute('aria-valuetext', clock);
      lamps.forEach(function (l, i) { l.setAttribute('aria-pressed', i < solved); });
      $$('.five.lamp', wid).forEach(function (l, i) {
        l.classList.toggle('on', i < solved);
        l.classList.toggle('next', look[0] === 'late' && i === solved);
      });
    };
    var speak = function () { tell(); $('#wid-say').textContent = 'The widget says: ' + $('.w-line', wid).textContent + '. ' + $('.w-detail', wid).textContent + '.'; };
    hour.value = Math.max(5, new Date().getHours());
    hour.addEventListener('input', tell);
    hour.addEventListener('change', speak);
    lamps.forEach(function (l, i) { l.addEventListener('click', function () { solved = solved === i + 1 ? i : i + 1; speak(); }); });
    tell();
  }

  // The long picture: two buttons for people without a sideways scroll.
  $$('[data-turn]').forEach(function (b) {
    b.addEventListener('click', function () {
      var reel = $('#reel');
      reel.scrollBy({ left: b.dataset.turn * $('li', reel).offsetWidth * 2, behavior: still ? 'auto' : 'smooth' });
    });
  });

  // ---- Light all five: five small boards, each with exactly one answer.
  // Nothing is stored, so a reload starts the day again.
  var el = $('#board');
  if (!el) return;
  var play = $('#play'), say = $('#say'), tilo = $('.peeker'), tabs = $$('#tabs li');
  var range = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; };
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  var has = function (a, x) { return a.indexOf(x) >= 0; };
  var use = function (id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var rows = function (n) {
    return range(n).map(function (r) { return range(n).map(function (c) { return r * n + c; }); })
      .concat(range(n).map(function (c) { return range(n).map(function (r) { return r * n + c; }); }));
  };
  var set = function (st, s, v) { var t = st.slice(); t[s] = v; return t; };

  // Each game: n, rule, start, tap(state, square), see(state) for what to draw,
  // done(state), hint(state) with the words, the squares to outline and the move.
  // see() gives cells [{c: classes, h: html, l: label}], under (svg), note.

  // Lanterns: the app's own walkthrough board and words
  // (app/lib/tutorial/how_to_play_screen.dart).
  var lanterns = (function () {
    var n = 5, Z = 'AAEEEAACEEDDDDEDDDBBDDBBB';
    var COLOUR = { A: ['apricot', '#FFD9A8'], B: ['teal', '#7DBDB7'], C: ['salmon', '#F9B8A2'], D: ['lilac', '#CBC7F0'], E: ['blue', '#6FA3C8'] };
    var HINTS = [
      [7, [7], 'Every colour needs one lantern. The salmon colour is a single square, so its lantern must go there.'],
      [0, [0, 1, 5, 6], 'Each row and column has one lantern, and lanterns never touch. That leaves the apricot colour only one free square.'],
      [14, [10, 11, 12, 13, 14], 'The third row has one free square left. Place its lantern.'],
      [16, [15, 16, 17, 18, 19], 'The fourth row is down to one free square too.'],
      [23, [], 'One lantern to go. Can you find its square?']
    ];
    var ANSWER = HINTS.map(function (h) { return h[0]; });
    var on = function (st) { return range(25).filter(function (s) { return st[s] === 2; }); };
    function bad(st) {
      return on(st).filter(function (a) {
        return on(st).some(function (b) {
          var dr = Math.abs(Math.floor(a / n) - Math.floor(b / n)), dc = Math.abs(a % n - b % n);
          return a !== b && (!dr || !dc || Z[a] === Z[b] || (dr < 2 && dc < 2));
        });
      });
    }
    return {
      name: 'Lanterns', n: n, start: range(25).map(function () { return 0; }),
      rule: 'Put one lantern in every row, column and colour. Lanterns never touch, not even corner to corner. Tap once for a dot, which means "not here", and again for a lantern.',
      tap: function (st, s) { return set(st, s, (st[s] + 1) % 3); },
      see: function (st) {
        var b = bad(st);
        return {
          cells: st.map(function (m, s) {
            return { z: COLOUR[Z[s]][1], c: ['', 'dot', 'lan'][m] + (has(b, s) ? ' bad' : ''), h: m === 2 ? use('i-lanterns') : '', l: COLOUR[Z[s]][0] + ', ' + ['empty', 'dot', 'lantern'][m] };
          }),
          note: b.length ? 'The lanterns with a red ring break a rule.' : ''
        };
      },
      done: function (st) { return on(st).length === n && !bad(st).length; },
      hint: function (st) {
        var wrong = on(st).filter(function (s) { return !has(ANSWER, s); });
        if (wrong.length) return { t: wrong.length === 1 ? 'The outlined lantern is in the wrong place. Take it back first.' : 'The outlined lanterns are in the wrong place. Take them back first.', look: wrong, go: st.map(function (m, s) { return has(wrong, s) ? 0 : m; }), fix: true };
        var h = HINTS.filter(function (x) { return st[x[0]] !== 2; })[0];
        return { t: h[2], look: h[1], go: set(st, h[0], 2) };
      }
    };
  })();

  // Fields: number squares, and each field's first and last square.
  var fields = (function () {
    var n = 5, NUM = { 5: 6, 2: 4, 9: 2, 12: 3, 16: 5, 20: 3, 23: 2 };
    var ANSWER = [[0, 11], [2, 8], [4, 9], [12, 14], [15, 19], [20, 22], [23, 24]];
    var TINT = ['#FFD9A8', '#CBC7F0', '#A9D6CF', '#F9B8A2', '#A8CDE4', '#DDE9A9', '#FFE59E'];
    var box = function (a, b) {
      var r0 = Math.min(Math.floor(a / n), Math.floor(b / n)), r1 = Math.max(Math.floor(a / n), Math.floor(b / n));
      var c0 = Math.min(a % n, b % n), c1 = Math.max(a % n, b % n);
      return { r: r0, c: c0, h: r1 - r0 + 1, w: c1 - c0 + 1, k: [r0 * n + c0, r1 * n + c1],
        s: range(25).filter(function (s) { var r = Math.floor(s / n), c = s % n; return r >= r0 && r <= r1 && c >= c0 && c <= c1; }) };
    };
    var nums = function (b) { return b.s.filter(function (s) { return NUM[s]; }); };
    var fits = function (b) { var m = nums(b); return m.length === 1 && NUM[m[0]] === b.s.length; };
    var boxes = function (st) { return st.f.map(function (f) { return box(f[0], f[1]); }); };
    var add = function (st, a, b) {
      var me = box(a, b);
      return { f: st.f.filter(function (f) { return !box(f[0], f[1]).s.some(function (s) { return has(me.s, s); }); }).concat([me.k]), a: -1 };
    };
    var right = function (f) { return ANSWER.some(function (a) { return a[0] === f[0] && a[1] === f[1]; }); };
    // Every field that could hold this number, given the fields already drawn.
    function ways(st, s) {
      var taken = [].concat.apply([], boxes(st).map(function (b) { return b.s; })), seen = {};
      range(25).forEach(function (a) {
        range(25).forEach(function (b) {
          var x = box(a, b);
          if (has(x.s, s) && fits(x) && !x.s.some(function (q) { return has(taken, q); })) seen[x.k] = x;
        });
      });
      return Object.keys(seen).map(function (k) { return seen[k]; });
    }
    return {
      name: 'Fields', n: n, drag: true, start: { f: [], a: -1 },
      rule: 'Split the land into rectangles. Each field holds one number, and the number says how many squares the field has. Drag across a field, or tap two opposite corners.',
      tap: function (st, s) {
        if (st.a >= 0) return add(st, st.a, s);
        var left = st.f.filter(function (f) { return !has(box(f[0], f[1]).s, s); });
        return left.length < st.f.length ? { f: left, a: -1 } : { f: st.f, a: s };
      },
      over: function (st, from, to) { return add({ f: st.f, a: -1 }, from, to); },
      see: function (st) {
        var bs = boxes(st), wrong = bs.some(function (b) { return !fits(b); });
        return {
          cells: range(25).map(function (s) {
            var i = bs.filter(function (b) { return has(b.s, s); })[0];
            return { c: st.a === s ? 'look' : '', h: NUM[s] || '', l: (NUM[s] ? 'number ' + NUM[s] : 'no number') + (i ? ', in a field of ' + i.s.length + (fits(i) ? '' : ' that doesn\'t fit') : st.a === s ? ', first corner' : '') };
          }),
          under: bs.map(function (b) {
            var ok = fits(b), m = nums(b)[0], t = TINT[Object.keys(NUM).indexOf(String(m))];
            return '<rect x="' + (b.c * 60 + 3) + '" y="' + (b.r * 60 + 3) + '" width="' + (b.w * 60 - 6) + '" height="' + (b.h * 60 - 6) + '" rx="12" fill="' + (ok ? t : '#fff') + '" stroke="' + (ok ? '#1E2A44' : '#C8321E') + '" stroke-width="' + (ok ? 2.5 : 5) + '"/>';
          }).join(''),
          note: st.a >= 0 ? 'Now tap the opposite corner.' : wrong ? 'A field with a red edge needs one number, and as many squares as it says.' : ''
        };
      },
      done: function (st) {
        var bs = boxes(st);
        return bs.every(fits) && bs.reduce(function (t, b) { return t + b.s.length; }, 0) === 25;
      },
      hint: function (st) {
        var wrong = st.f.filter(function (f) { return !right(f); });
        if (wrong.length) return { t: 'The outlined field is in the wrong place. Take it back first.', look: box(wrong[0][0], wrong[0][1]).s, go: { f: st.f.filter(function (f) { return f !== wrong[0]; }), a: -1 }, fix: true };
        var taken = [].concat.apply([], boxes(st).map(function (b) { return b.s; }));
        var pick = Object.keys(NUM).map(Number).filter(function (s) { return !has(taken, s); })
          .map(function (s) { return { s: s, w: ways(st, s) }; }).filter(function (x) { return x.w.length === 1; })[0];
        return { t: 'Only one field of ' + NUM[pick.s] + ' squares can hold this ' + NUM[pick.s] + '. Draw it here.', look: pick.w[0].s, go: add({ f: st.f, a: -1 }, pick.w[0].k[0], pick.w[0].k[1]) };
      }
    };
  })();

  // Trail: the numbered squares in order, and the one line that works.
  var trail = (function () {
    var n = 4, STOPS = [2, 13, 10, 5, 12], ANSWER = [2, 3, 7, 11, 15, 14, 13, 9, 10, 6, 5, 1, 0, 4, 8, 12];
    var beside = function (a, b) { return Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n) === 1; };
    var want = function (st) { return STOPS.filter(function (s) { return !has(st, s); })[0]; };
    var num = function (s) { return STOPS.indexOf(s) + 1; };
    var why = function (st, s) {
      if (!beside(st[st.length - 1], s)) return 'The line moves one square at a time, up, down or across.';
      if (num(s) && s !== want(st)) return 'Pass the numbers in order. Next is ' + num(want(st)) + '.';
      return '';
    };
    var step = function (st, s) {
      var at = st.indexOf(s);
      if (at >= 0) return st.slice(0, Math.max(1, at === st.length - 1 ? at : at + 1));
      return why(st, s) ? st : st.concat([s]);
    };
    return {
      name: 'Trail', n: n, drag: true, start: [2],
      rule: 'Draw one line from 1 to 5, passing the numbers in order and every square. Drag from the 1, or tap square by square. Tap the line to take it back.',
      tap: step, why: function (st, s) { return has(st, s) ? '' : why(st, s); },
      over: function (st, from, to) {
        var at = st.indexOf(to);
        if (at >= 0) return st.slice(0, at + 1);
        return why(st, to) ? st : st.concat([to]);
      },
      grab: function (st, s) { return has(st, s) || (!why(st, s)); },
      see: function (st) {
        var last = st[st.length - 1], pts = st.map(function (s) { return (s % n * 60 + 30) + ' ' + (Math.floor(s / n) * 60 + 30); });
        return {
          cells: range(16).map(function (s) {
            var on = has(st, s);
            return { c: (num(s) ? 'stop' : '') + (on ? ' on' : ''), h: num(s) ? '<b>' + num(s) + '</b>' : '', l: (num(s) ? 'number ' + num(s) : 'no number') + (s === last ? ', end of the line' : on ? ', on the line' : '') };
          }),
          under: '<path d="M' + pts.join('L') + (st.length < 2 ? 'h.01' : '') + '" fill="none" stroke="#5BA8A2" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>',
          note: !want(st) && st.length < 16 ? 'The line has to pass every square before it ends.' : ''
        };
      },
      done: function (st) { return st.length === 16; },
      hint: function (st) {
        var k = 0;
        while (k < st.length && st[k] === ANSWER[k]) k++;
        if (k < st.length) return { t: 'The line goes wrong after the outlined square. Take it back to there.', look: [ANSWER[k - 1]], go: ANSWER.slice(0, k), fix: true };
        return { t: 'Go to the outlined square next. No other way can pass every square in order.', look: [ANSWER[k]], go: ANSWER.slice(0, k + 1) };
      }
    };
  })();

  // Mini Sudoku and Leaf & Stone: fill the squares from a few that are given.
  function fill(o) {
    var blank = o.given.map(Number);
    var wrong = function (st) { return range(16).filter(function (s) { return st[s] && st[s] !== o.answer[s]; }); };
    return {
      name: o.name, n: 4, rule: o.rule, start: blank, max: o.max,
      fixed: function (s) { return !!blank[s]; },
      tap: function (st, s) { return blank[s] ? st : set(st, s, (st[s] + 1) % (o.max + 1)); },
      see: function (st) {
        var b = o.bad(st);
        return {
          cells: st.map(function (v, s) {
            return { c: (blank[s] ? 'given' : v ? 'full' : '') + (has(b, s) ? ' bad' : ''), h: v ? o.draw(v) : '', l: (v ? o.say(v) : 'empty') + (blank[s] ? ', given' : '') };
          }),
          note: b.length ? o.clash : ''
        };
      },
      done: function (st) { return st.every(Boolean) && !o.bad(st).length; },
      hint: function (st) {
        var w = wrong(st);
        if (w.length) return { t: w.length === 1 ? 'The outlined square isn\'t right. Empty it first.' : 'The outlined squares aren\'t right. Empty them first.', look: w, go: st.map(function (v, s) { return has(w, s) ? 0 : v; }), fix: true };
        var h = o.next(st);
        return { t: h.t, look: h.look, go: set(st, h.s, o.answer[h.s]) };
      }
    };
  }

  var LINES = rows(4);
  var BOXES = [0, 2, 8, 10].map(function (s) { return [s, s + 1, s + 4, s + 5]; });
  var sudoku = fill({
    name: 'Mini Sudoku', max: 4,
    rule: 'Put 1 to 4 in every row, column and box of four. Tap a square to change its number, or type one.',
    given: '0000002020404010'.split(''), answer: '1234342121434312'.split('').map(Number),
    draw: String, say: String, clash: 'The numbers with a red ring repeat in a row, column or box.',
    bad: function (st) {
      return range(16).filter(function (s) {
        return st[s] && LINES.concat(BOXES).some(function (l) { return has(l, s) && l.some(function (q) { return q !== s && st[q] === st[s]; }); });
      });
    },
    next: function (st) {
      var s = range(16).filter(function (q) {
        var seen = {};
        LINES.concat(BOXES).forEach(function (l) { if (has(l, q)) l.forEach(function (x) { if (st[x]) seen[st[x]] = 1; }); });
        return !st[q] && Object.keys(seen).length === 3;
      })[0];
      return { s: s, look: [s], t: 'Only one number is left for the outlined square. Check its row, column and box.' };
    }
  });

  var THING = ['', 'leaf', 'stone'], THINGS = ['', 'leaves', 'stones'];
  var leaf = fill({
    name: 'Leaf & Stone', max: 2,
    rule: 'Put two leaves and two stones in every row and column, never three the same in a row. Tap once for a leaf and again for a stone.',
    given: '0200100010100000'.split(''), answer: '2211112212122121'.split('').map(Number),
    draw: function (v) { return use(THING[v]); }, say: function (v) { return THING[v]; },
    clash: 'A red ring marks too many of one kind in a line.',
    bad: function (st) {
      var b = {};
      LINES.forEach(function (l) {
        [1, 2].forEach(function (v) {
          var same = l.filter(function (s) { return st[s] === v; });
          if (same.length > 2) same.forEach(function (s) { b[s] = 1; });
        });
      });
      return Object.keys(b).map(Number);
    },
    next: function (st) {
      var out = null;
      LINES.forEach(function (l) {
        [1, 2].forEach(function (v) {
          var free = l.filter(function (s) { return !st[s]; });
          if (!out && free.length && l.filter(function (s) { return st[s] === v; }).length === 2) out = { s: free[0], look: l, t: 'This line has both its ' + THINGS[v] + '. The rest are ' + THINGS[3 - v] + '.' };
        });
      });
      if (out) return out;
      LINES.forEach(function (l) {
        [0, 1].forEach(function (i) {
          var t = l.slice(i, i + 3), free = t.filter(function (s) { return !st[s]; }), full = t.filter(function (s) { return st[s]; });
          if (!out && free.length === 1 && st[full[0]] === st[full[1]]) out = { s: free[0], look: free, t: 'A ' + THING[st[full[0]]] + ' here would make three in a row, so it must be a ' + THING[3 - st[full[0]]] + '.' };
        });
      });
      return out;
    }
  });

  var GAMES = [lanterns, fields, trail, sudoku, leaf];
  var FILLS = ['The sky fills with colour.', 'The islands rise.', 'The sea rolls in.', 'The palm trees grow.', 'The lighthouse and the boat arrive.'];
  // The small copies (on the shelf, and beside the message on a phone) become
  // real ones, because styles don't follow into <use>.
  var copies = [$('#coast')].concat($$('[href="#coast"]').map(function (u) {
    var c = $('#coast').cloneNode(true);
    c.removeAttribute('id');
    u.parentNode.replaceChild(c, u);
    return c;
  }));
  var day = GAMES.map(function (g) { return { st: g.start, past: [], won: false }; });
  var now = 0, hints = 0, tip = null, squares = [], under = null;
  var count = function () { return day.filter(function (d) { return d.won; }).length; };
  var toGo = function () { return range(5).map(function (i) { return (now + i) % 5; }).filter(function (i) { return !day[i].won; })[0]; };

  function focusOn(s) {
    squares.forEach(function (b, k) { b.tabIndex = k === s ? 0 : -1; });
    squares[s].focus({ preventScroll: true });
  }

  function open(i) {
    now = i;
    tip = null;
    var g = GAMES[i];
    el.innerHTML = '';
    el.style.setProperty('--n', g.n);
    el.classList.toggle('drag', !!g.drag);
    $('#name').textContent = g.name;
    $('#rule').textContent = g.rule;
    under = null;
    if (g.drag) {
      el.innerHTML = '<svg class="under" aria-hidden="true" viewBox="0 0 ' + g.n * 60 + ' ' + g.n * 60 + '"><g>' +
        range(g.n * g.n).map(function (s) { return '<rect x="' + (s % g.n * 60 + 2) + '" y="' + (Math.floor(s / g.n) * 60 + 2) + '" width="56" height="56" rx="11" fill="#fff"/>'; }).join('') + '</g><g></g></svg>';
      under = el.firstChild.lastChild;
    }
    squares = range(g.n * g.n).map(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = s ? -1 : 0;
      b.addEventListener('click', function () {
        if (dragged) { dragged = false; return; }
        focusOn(s);
        watch(b);
        var d = day[now], why = GAMES[now].why && GAMES[now].why(d.st, s);
        if (!d.over) { if (why) draw(why); else move(GAMES[now].tap(d.st, s)); }
      });
      el.appendChild(b);
      return b;
    });
    draw();
  }

  function watch(b) {
    var r = b.getBoundingClientRect();
    look(tilo, r.left + r.width / 2, r.top + r.height / 2);
  }

  // A new state for the board on screen: remember the old one, check for a win.
  function move(st) {
    var d = day[now], g = GAMES[now];
    if (JSON.stringify(st) === JSON.stringify(d.st)) return;
    d.past.push(copy(d.st));
    d.st = st;
    tip = null;
    if (g.done(st)) {
      d.over = true;
      if (!d.won) { d.won = true; reward(now); }
    }
    draw();
  }

  function draw(text) {
    var d = day[now], g = GAMES[now], v = g.see(d.st), n = count();
    v.cells.forEach(function (c, s) {
      var b = squares[s];
      b.className = 'sq ' + c.c + (tip && has(tip.look, s) ? ' look' : '');
      if (c.z) b.style.setProperty('--z', c.z);
      if (b.dataset.h !== String(c.h)) { b.innerHTML = c.h; b.dataset.h = c.h; }
      b.setAttribute('aria-label', 'Row ' + (Math.floor(s / g.n) + 1) + ', column ' + (s % g.n + 1) + ', ' + c.l + (/ bad/.test(c.c) ? ', breaks a rule' : ''));
    });
    if (under) under.innerHTML = v.under;
    play.classList.toggle('joy', !!d.over);
    say.textContent = d.over ? (n === 5 ? 'That\'s all five, ' + (hints ? 'with ' + hints + (hints === 1 ? ' hint' : ' hints') : 'without a hint') + '. Your picture is finished, and it\'s on the shelf.' : 'Solved. ' + FILLS[now])
      : text || (tip ? tip.t : v.note);
    $('#idle').hidden = !!say.textContent;
    $('#undo').disabled = !d.past.length || !!d.over;
    $('#clear').disabled = !d.past.length && !d.over;
    $('#clear').textContent = d.over ? 'Replay' : 'Clear';
    $('#hint').disabled = !!d.over;
    $('#hint').textContent = !tip ? 'Hint' : tip.fix ? 'Take it back' : 'Do it for me';
    var next = toGo();
    $('#next').hidden = !d.over || n === 5;
    if (n < 5) $('#next').textContent = 'Next: ' + GAMES[next].name;
    $('#done').hidden = $('#again').hidden = !(d.over && n === 5);
    tabs.forEach(function (t, i) {
      t.classList.toggle('lit', day[i].won);
      t.classList.toggle('next', i === now);
      var b = t.firstChild;
      b.setAttribute('aria-pressed', i === now);
      b.setAttribute('aria-label', GAMES[i].name + (day[i].won ? ', solved' : ''));
    });
    // The picture, the small trays and the shelf follow the same count.
    copies.forEach(function (c) { $$('.layer', c).forEach(function (l, i) { l.classList.toggle('lit', day[i].won); }); });
    $('#tally').textContent = n + ' of 5 lit';
    $$('.chase i').forEach(function (t, i) { t.classList.toggle('on', day[i].won); });
    $$('.tray i').forEach(function (t, i) { t.classList.toggle('on', n ? day[i].won : !i); });
    $('#go-words').textContent = !n ? 'Light the first tile' : n < 5 ? 'Light the next tile' : 'All five lit';
    $('#chase-words').textContent = n + ' of 5 lit';
    $('#mine-note').innerHTML = n < 5 ? 'The coast is ' + (n ? 'half-coloured' : 'still a sketch') + '. <a href="#try">Light the five tiles</a> to ' + (n ? 'finish it' : 'colour it in') + '.' : 'You coloured the coast. It\'s the second picture here.';
    chase();
  }

  // Squares in the app's colours burst from the picture.
  function reward(i) {
    var all = count() === 5, prize = $('#prize');
    tabs.forEach(function (t, k) { t.classList.toggle('fresh', k === i || all); });
    if (still) return;
    prize.classList.remove('pop');
    void prize.offsetWidth;
    prize.classList.add('pop');
    var paint = ['#FFD166', '#FF8A5C', '#5BA8A2', '#B3B0E0', '#1E2A44'];
    (all ? [$('.frame', prize), $('#board').parentNode] : [$('.frame', prize)]).forEach(function (from) {
      range(all ? 36 : 14).forEach(function (k) {
        var b = document.createElement('i'), a = Math.random() * 6.283, far = 70 + Math.random() * (all ? 190 : 90);
        b.className = 'bit';
        b.style.background = paint[k % 5];
        b.style.setProperty('--x', Math.round(Math.cos(a) * far) + 'px');
        b.style.setProperty('--y', Math.round(Math.sin(a) * far) + 'px');
        b.style.setProperty('--r', Math.round(Math.random() * 540) + 'deg');
        from.parentNode === prize ? prize.appendChild(b) : from.appendChild(b);
        setTimeout(function () { b.remove(); }, 1400);
      });
    });
  }

  // The small tray in the corner shows while a started day is off screen.
  var away = false;
  function chase() { var n = count(); $('#chase').hidden = !away || !n || n === 5; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { away = !e[e.length - 1].isIntersecting; chase(); }).observe($('#try'));
  }

  // Dragging, for the line in Trail and the fields in Fields.
  var drag = null, dragged = false;
  var under_finger = function (e) {
    var t = document.elementFromPoint(e.clientX, e.clientY);
    return t && t.closest ? squares.indexOf(t.closest('.sq')) : -1;
  };
  el.addEventListener('pointerdown', function (e) {
    var g = GAMES[now], d = day[now], s = under_finger(e);
    dragged = false;
    drag = null;
    if (!g.over || d.over || s < 0 || e.button || (g.grab && !g.grab(d.st, s))) return;
    drag = { from: s, at: s, was: d.st };
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    var s = under_finger(e), g = GAMES[now], d = day[now];
    if (s < 0 || s === drag.at) return;
    if (!dragged) {
      dragged = true;
      tip = null;
      if (g.grab) d.st = g.over(d.st, drag.from, drag.from);
    }
    drag.at = s;
    d.st = g.grab ? g.over(d.st, drag.from, s) : g.over(drag.was, drag.from, s);
    watch(squares[s]);
    draw();
  });
  var drop = function () {
    if (!drag) return;
    var d = day[now], st = d.st;
    if (dragged) { d.st = drag.was; drag = null; move(st); draw(); setTimeout(function () { dragged = false; }, 0); }
    drag = null;
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);

  el.addEventListener('keydown', function (e) {
    var g = GAMES[now], n = g.n, s = squares.indexOf(document.activeElement), r = Math.floor(s / n), c = s % n;
    if (s < 0) return;
    if (e.key === 'ArrowRight') { if (c < n - 1) s++; }
    else if (e.key === 'ArrowLeft') { if (c > 0) s--; }
    else if (e.key === 'ArrowDown') { if (r < n - 1) s += n; }
    else if (e.key === 'ArrowUp') { if (r > 0) s -= n; }
    else if (g === sudoku && /^[0-4]$/.test(e.key) && !day[now].over) { if (!g.fixed(s)) move(set(day[now].st, s, +e.key)); }
    else return;
    e.preventDefault();
    focusOn(s);
  });

  $('#undo').addEventListener('click', function () { var d = day[now]; if (d.past.length) { d.st = d.past.pop(); tip = null; draw(); } });
  $('#clear').addEventListener('click', function () {
    var d = day[now], g = GAMES[now];
    if (d.over) { d.over = false; d.past = []; d.st = g.start; tip = null; draw(); } else move(g.start);
  });
  $('#hint').addEventListener('click', function () {
    if (tip) { var go = tip.go; move(go); return; }
    tip = GAMES[now].hint(day[now].st);
    if (!tip.fix) hints++;
    draw();
  });
  function show(i) { open(i); focusOn(0); }
  tabs.forEach(function (t, i) { t.firstChild.addEventListener('click', function () { open(i); }); });
  $('#next').addEventListener('click', function () { show(toGo()); });
  $('#again').addEventListener('click', function () {
    day = GAMES.map(function (g) { return { st: g.start, past: [], won: false }; });
    hints = 0;
    show(0);
  });
  $$('[data-open]').forEach(function (a) { a.addEventListener('click', function () { open(+a.dataset.open); }); });
  open(0);
})();
