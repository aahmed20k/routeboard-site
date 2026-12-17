/* The hero map. A made-up county, planned for real in the browser: score the
   stops, pick the best area, fill the day, then find a short driving order
   along the roads. It is a simplified version of what the product does. */
(function () {
  var svg = document.getElementById('map');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var UNITS_TO_MILES = 0.055;

  var N = { A:[150,125],B:[285,88],C:[425,72],D:[590,112],E:[172,255],F:[312,232],G:[452,212],H:[612,262],
            I:[158,392],J:[292,378],K:[436,366],L:[592,402],M:[205,532],N:[340,520],O:[474,512],P:[622,548],
            Q:[252,668],R:[402,660],S:[560,682] };
  var E = ('AB BC CD AE BF CG DH EF FG GH EI FJ GK HL IJ JK KL IM JN KO LP MN NO OP MQ NR OR QR RS PS').split(' ');
  var HWY = ['CG','GK','KO','OR','IJ','JK','KL'];
  // Roads that only leave the map.
  var OUT = [['D',1010,60],['H',1010,238],['P',1010,612],['B',200,-400],['S',680,1200],['Q',190,1200]];
  var OUTH = [['L',1010,436],['C',380,-400],['R',350,1200]];
  var TOWN = { A:['Port Alden',-6,-40],D:['Fairmoor',-52,-26],F:['Millbrook',-122,-22],I:['Grayling',26,-18],
               K:['Carrow',16,-18],N:['Elm Fork',-92,-18],P:['Stratton',-108,42],S:['Dunmere',-78,42] };

  // edge, position along it, town, name, tier, days since last visit, prescribers, where they send now
  var P = 'uses a rival', H = 'uses a hospital', X = 'in-house';
  var OFF = [
    ['FG',.16,'F','Millbrook Neurology','A',25,4,P],['EF',.80,'F','Mill Street Allergy','A',22,3,P],
    ['FJ',.24,'F','Northgate GI','B',47,3,P],['BF',.74,'F','Millbrook Pulmonary','B',38,2,H],
    ['KO',.22,'K','Carrow Rheumatology','A',20,3,P],['KL',.18,'K','Carrow Immunology','A',17,4,H],
    ['GK',.78,'K','Union Road Neurology','B',41,2,P],['JK',.74,'K','Carrow Infectious Disease','B',36,2,P],
    ['DH',.20,'D','Fairmoor Allergy','A',19,3,P],['CD',.80,'D','Fairmoor GI','B',44,3,P],
    ['DH',.48,'D','Hillcrest Rheumatology','B',33,2,X],['CD',.56,'D','East Lake Neurology','B',35,1,P],
    ['AB',.22,'A','Port Alden Neurology','A',16,3,P],['AE',.30,'A','Harbor Immunology','B',40,2,P],
    ['AB',.50,'A','Harbor GI','C',71,2,H],['AE',.60,'A','Alden Family Medicine','C',66,1,P],
    ['IJ',.22,'I','Grayling Pulmonary','B',42,2,P],['EI',.72,'I','Lakeside Allergy','A',15,2,P],
    ['IM',.26,'I','Grayling Rheumatology','B',31,2,H],['IJ',.48,'I','Shoreline Neurology','C',68,1,P],
    ['NO',.20,'N','Elm Fork Immunology','A',18,3,P],['MN',.76,'N','Elm Fork GI','B',39,2,P],
    ['NR',.28,'N','Southside Neurology','B',34,2,P],['JN',.76,'N','Fork Creek Allergy','C',73,1,H],
    ['LP',.74,'P','Stratton Infectious Disease','A',18,2,P],['OP',.82,'P','Stratton Neurology','B',43,3,P],
    ['PS',.22,'P','Quarry Road GI','B',32,2,H],['OP',.60,'P','Stratton Allergy','C',64,1,P],
    ['RS',.78,'S','Dunmere Rheumatology','A',16,3,P],['PS',.76,'S','Dunmere Neurology','B',37,2,P],
    ['RS',.52,'S','River Bend Immunology','B',34,1,P],['RS',.28,'S','Dunmere GI','C',70,1,X]
  ].map(function (o, i) {
    var a = N[o[0][0]], b = N[o[0][1]];
    return { id:'o'+i, edge:o[0], t:o[1], town:o[2], name:o[3], tier:o[4], base:o[5], days:o[5], rx:o[6], to:o[7], done:false,
             x:a[0]+(b[0]-a[0])*o[1], y:a[1]+(b[1]-a[1])*o[1] };
  });

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var pt = function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); };
  var line = function (ps) { return 'M' + ps.map(pt).join('L'); };

  svg.setAttribute('viewBox', '100 34 560 716');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  /* ---- the land and the roads ---- */
  el('path', { d:'M170 -400C180 -260 160 -140 128 -60C92 20 78 70 96 128S140 214 108 262 72 344 104 402 168 470 146 540 178 640 168 700 150 800 176 860 190 1000 170 1200H2600V-400Z', fill:'#F3F5F9', stroke:'#BBD3F3', 'stroke-width':5 }, svg);
  el('path', { d:'M478 96C520 84 560 130 548 172S500 206 482 176 448 108 478 96Z', fill:'#DFF0E4' }, svg);
  el('path', { d:'M330 420C372 400 408 430 404 468S352 500 332 476 300 436 330 420Z', fill:'#DFF0E4' }, svg);
  el('path', { d:'M646 300C720 280 790 330 770 372S668 388 650 356 616 310 646 300Z', fill:'#DFF0E4' }, svg);
  el('path', { d:'M120 470C200 440 240 466 268 452S360 430 400 448 500 470 540 452 640 470 700 452 900 500 1400 470', fill:'none', stroke:'#D6E6FB', 'stroke-width':11, 'stroke-linecap':'round' }, svg);

  var small = [], big = [];
  E.forEach(function (e) { (HWY.indexOf(e) < 0 ? small : big).push(line([N[e[0]], N[e[1]]])); });
  OUT.forEach(function (o) { small.push(line([N[o[0]], [o[1], o[2]], [o[1] + 1400, o[2]]].slice(0, o[1] > 1000 ? 3 : 2))); });
  OUTH.forEach(function (o) { big.push(line([N[o[0]], [o[1], o[2]], [o[1] + 1400, o[2]]].slice(0, o[1] > 1000 ? 3 : 2))); });
  var rd = { fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round' };
  function road(d, color, w) { el('path', Object.assign({ d:d.join(''), stroke:color, 'stroke-width':w }, rd), svg); }
  road(small, '#D8DFEB', 9); road(big, '#BFCADB', 12); road(small, '#FFFFFF', 6); road(big, '#FFFFFF', 8);

  var gPast = el('g', {}, svg), gOff = el('g', {}, svg), gRoute = el('g', {}, svg), gTown = el('g', {}, svg), gPins = el('g', {}, svg);
  for (var k in TOWN) el('text', { x:N[k][0] + TOWN[k][1], y:N[k][1] + TOWN[k][2], 'class':'town' }, gTown).textContent = TOWN[k][0];
  OFF.forEach(function (o) { o.dot = el('circle', { cx:o.x, cy:o.y, r:6.5, 'class':'office' }, gOff); });

  /* ---- the road graph, with every office spliced into its road ---- */
  var pos = {}, adj = {};
  for (k in N) { pos[k] = N[k]; adj[k] = {}; }
  OFF.forEach(function (o) { pos[o.id] = [o.x, o.y]; adj[o.id] = {}; });
  E.forEach(function (e) {
    var on = OFF.filter(function (o) { return o.edge === e; }).sort(function (a, b) { return a.t - b.t; });
    var chain = [e[0]].concat(on.map(function (o) { return o.id; }), e[1]);
    for (var i = 1; i < chain.length; i++) {
      var a = pos[chain[i-1]], b = pos[chain[i]], d = Math.hypot(a[0]-b[0], a[1]-b[1]);
      adj[chain[i-1]][chain[i]] = d; adj[chain[i]][chain[i-1]] = d;
    }
  });
  var memo = {};
  function from(s) {
    if (memo[s]) return memo[s];
    var dist = {}, prev = {}, open = Object.keys(adj);
    open.forEach(function (n) { dist[n] = Infinity; }); dist[s] = 0;
    while (open.length) {
      open.sort(function (a, b) { return dist[a] - dist[b]; });
      var u = open.shift();
      for (var v in adj[u]) if (dist[u] + adj[u][v] < dist[v]) { dist[v] = dist[u] + adj[u][v]; prev[v] = u; }
    }
    return (memo[s] = { dist:dist, prev:prev });
  }
  function path(a, b) {
    var p = [b], pr = from(a).prev;
    while (p[0] !== a) p.unshift(pr[p[0]]);
    return p;
  }

  /* ---- planning ---- */
  var START = 'K', CAD = { A:14, B:30, C:60 }, TV = { A:3, B:2, C:1 };
  function score(o) {
    var late = Math.min(o.days / CAD[o.tier], 2);
    if (late < .75) late *= .1;
    return TV[o.tier] * late * (.7 + o.rx * .15) * (o.to === P ? 1 : .6);
  }
  function plan(n) {
    var best = null, towns = Object.keys(TOWN);
    var by = {};
    towns.forEach(function (t) {
      by[t] = OFF.filter(function (o) { return o.town === t; }).sort(function (a, b) { return score(b) - score(a); });
      var s = by[t].slice(0, n).reduce(function (x, o) { return x + score(o); }, 0);
      if (!best || s > best.s) best = { t:t, s:s };
    });
    var picked = by[best.t].filter(function (o) { return score(o) > .6; }).slice(0, n);
    var near = from(best.t).dist;
    OFF.filter(function (o) { return picked.indexOf(o) < 0; })
       .sort(function (a, b) { return score(b) / (60 + near[b.id]) - score(a) / (60 + near[a.id]); })
       .slice(0, n - picked.length).forEach(function (o) { picked.push(o); });
    // Six stops at most, so every order can be tried.
    var win = { d:Infinity };
    (function go(at, left, d, seq) {
      if (d >= win.d) return;
      if (!left.length) { win = { d:d, seq:seq }; return; }
      left.forEach(function (o, i) {
        go(o.id, left.slice(0, i).concat(left.slice(i + 1)), d + from(at).dist[o.id], seq.concat(o));
      });
    })(START, picked, 0, []);
    return win;
  }

  /* ---- showing it ---- */
  var DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday'], day = 0, cur = null, count = 5;
  var $ = function (id) { return document.getElementById(id); };
  function why(o) {
    var over = o.days - CAD[o.tier];
    return TRADES[trade].tier[o.tier] + ', ' + (over > 0 ? over + (over === 1 ? ' day' : ' days') + ' late' : over === 0 ? 'due today' : 'due in ' + -over + (over === -1 ? ' day' : ' days')) +
      ', ' + reason(o);
  }
  // The same map in each business's own words.
  var TRADES = {
    rx:   { tier:{ A:'Tier A', B:'Tier B', C:'Tier C' }, why:[['uses a rival','new doctor','two suppliers'], ['uses a hospital'], ['in-house']] },
    med:  { tier:{ A:'Key', B:'Active', C:'New' }, why:[['reorder due','trial ending','wants samples'], ['new manager'], ['no order yet']],
            kinds:['Family Clinic','Dental','Urgent Care','Surgery Center','Eye Care','Pediatrics','Physical Therapy','Care Home'] },
    home: { tier:{ A:'Gold', B:'Silver', C:'Bronze' }, why:[['open quote','storm damage','asked for a bid'], ['new manager'], ['no job yet']],
            kinds:['Apartments','Builders','Realty','Storage','Condos','Insurance','Property Care','Hotel'], met:['Manager','Owner','Front desk','Nobody'] },
    food: { tier:{ A:'Top', B:'Regular', C:'Small' }, why:[['orders down','new owner','wants menu'], ['new menu'], ['no order yet']],
            kinds:['Bistro','Market','Cafe','Grill','Bakery','Deli','Kitchen','Pizza'], met:['Owner','Chef','Buyer','Nobody'] },
    build:{ tier:{ A:'Gold', B:'Silver', C:'Bronze' }, why:[['open quote','price request','big job soon'], ['new project'], ['no account yet']],
            kinds:['Roofing','Builders','Hardware','Remodeling','Electric','Plumbing','Lumber','Cabinets'], met:['Owner','Buyer','Foreman','Nobody'] }
  };
  var trade = $('trade').value;
  var KIND = / (Neurology|Allergy|GI|Pulmonary|Rheumatology|Immunology|Infectious Disease|Family Medicine)$/;
  function label(o) {
    var k = TRADES[trade].kinds;
    return k ? o.name.replace(KIND, '') + ' ' + k[OFF.indexOf(o) % k.length] : o.name;
  }
  function reason(o) {
    var r = TRADES[trade].why[[P, H, X].indexOf(o.to)];
    return r[OFF.indexOf(o) % r.length];
  }
  /* The rep's list. The stop they are driving to is open, with a check-in. */
  var at_ = 0;
  function node(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  // After each check-in the rep answers two questions, as in the app.
  var asking = 0, met = '', last = '';
  function ask(li, text, options, next, focus) {
    var box = node('div', 'ask2'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', text);
    box.append(node('em', '', text));
    options.forEach(function (t, i) {
      var b = node('button', '', t); b.type = 'button';
      b.addEventListener('click', function () { next(t); });
      box.append(b);
      if (focus && i === 0) setTimeout(function () { b.focus({ preventScroll:true }); }, 0);
    });
    li.append(box);
  }
  function list(focus) {
    var ol = $('plist'); ol.textContent = '';
    cur.seq.forEach(function (o, i) {
      var li = node('li', i < at_ ? 'past' : i === at_ ? 'next' : ''), d = node('div');
      li.append(node('b', '', i < at_ ? '\u2713' : String(i + 1)), d);
      d.append(node('strong', '', label(o)), node('span', '', i < at_ ? 'Visited, at the address' : why(o)));
      if (i === at_ && asking === 1) ask(li, 'Who did you meet?', TRADES[trade].met || ['Doctor','Manager','Front desk','Nobody'], function (t) { met = t; asking = 2; list(true); }, focus);
      else if (i === at_ && asking === 2) ask(li, 'How did it go?', ['Good','OK','Poor'], function (t) {
        last = label(o) + ', ' + (met === 'Nobody' ? 'met nobody' : 'met the ' + met.toLowerCase()) + ', went ' + { Good:'well', OK:'OK', Poor:'poorly' }[t];
        asking = 0; at_++; list(true);
      }, focus);
      else if (i === at_) {
        var b = node('button', 'btn', "I'm here"); b.type = 'button';
        b.setAttribute('aria-label', "I'm here, at " + label(o));
        b.addEventListener('click', function () { asking = 1; list(true); });
        li.append(b);
        if (focus) setTimeout(function () { b.focus({ preventScroll:true }); }, 0);
      }
      ol.append(li);
      gPins.children[i].setAttribute('class', 'pin' + (i < at_ ? ' past' : i === at_ ? ' next' : ''));
      gPins.children[i].lastChild.textContent = i < at_ ? '\u2713' : i + 1;
    });
    $('fplan').textContent = cur.seq.length; $('fdone').textContent = at_;
    $('fmiles').textContent = Math.round(cur.d * UNITS_TO_MILES);
    $('last').textContent = asking ? label(cur.seq[at_]) + ', rep is there now' : at_ ? last : 'Nobody visited yet today';
    if (at_ === cur.seq.length) {
      $('pstat').textContent = 'All ' + at_ + ' visited';
      $('pnext').className = 'btn';
      if (focus) $('pnext').focus({ preventScroll:true });
    } else $('pnext').className = 'btn ghost';
  }
  function draw() {
    cur = plan(count);
    var ids = [START], at = START;
    cur.seq.forEach(function (o) { ids = ids.concat(path(at, o.id).slice(1)); at = o.id; });
    cur.d_attr = line(ids.map(function (i) { return pos[i]; }));
    gRoute.textContent = ''; gPins.textContent = ''; $('plist').textContent = '';
    var cas = el('path', { d:cur.d_attr, 'class':'casing' }, gRoute), r = el('path', { d:cur.d_attr, 'class':'route' }, gRoute);
    if (!calm && r.animate) {
      var L = r.getTotalLength();
      [cas, r].forEach(function (p) {
        p.style.strokeDasharray = L;
        p.animate([{ strokeDashoffset:L }, { strokeDashoffset:0 }], { duration:1100, easing:'cubic-bezier(.45,0,.2,1)' })
         .onfinish = function () { p.style.strokeDasharray = ''; };
      });
    }
    cur.seq.forEach(function (o, i) {
      var g = el('g', { 'class':'pin', transform:'translate(' + o.x + ' ' + o.y + ')' }, gPins);
      el('circle', { r:15 }, g); el('text', { y:5.5 }, g).textContent = i + 1;
    });
    at_ = 0; asking = 0; list();
    $('pday').textContent = DAYS[day];
    $('pstat').textContent = count + ' stops, ' + Math.round(cur.d * UNITS_TO_MILES) + ' miles';
    $('pnext').textContent = day < 4 ? 'Plan ' + DAYS[day + 1] : 'Start over';
  }
  function reset() {
    day = 0; gPast.textContent = '';
    OFF.forEach(function (o) { o.days = o.base; o.dot.classList.remove('done'); });
  }
  $('pnext').addEventListener('click', function () {
    if (day === 4) { reset(); draw(); return; }
    el('path', { d:cur.d_attr, 'class':'past' }, gPast);
    OFF.forEach(function (o) { o.days += 1; });
    cur.seq.forEach(function (o) { o.days = 1; o.dot.classList.add('done'); });
    day++; draw();
  });
  document.querySelectorAll('input[name=n]').forEach(function (r) {
    r.addEventListener('change', function () { count = +r.value; draw(); });
  });
  $('trade').addEventListener('change', function () { trade = this.value; reset(); draw(); });
  count = +(document.querySelector('input[name=n]:checked') || { value:5 }).value;
  draw();
})();
