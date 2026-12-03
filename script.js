(function () {
  // Mobile nav
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('open', !open);
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
  });

  // Reveal on scroll
  var revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('in'); });
  }

  // Studio stages: EKG monitor, one heartbeat per stage
  (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stages = [
      { t: 'Discover', b: 'Work with healthcare professionals to uncover unmet needs, recurring inefficiencies and chances to improve patient care.', g: 'Is the need real and specific?', p: 'Clinical insight from Lakeland Regional Health.' },
      { t: 'Evaluate', b: 'Assess clinical significance, market demand, alternatives, intellectual property, regulatory questions and feasibility.', g: 'Is it worth pursuing?', p: 'Catapult business expertise, with clinical input from Lakeland Regional Health.' },
      { t: 'Design', b: 'Turn validated needs into product concepts, technical designs and working prototypes.', g: 'Can we build something testable?', p: 'Engineering and applied research: Central Florida universities, NI, Laritech and the Catapult makerspace.' },
      { t: 'Validate', b: 'Test, gather clinical input and user feedback, and evaluate performance to build the evidence for the next step.', g: 'Does the evidence support it?', p: 'Clinical input and validation from Lakeland Regional Health.' },
      { t: 'Refine', b: 'Work through design refinement, quality management, regulatory requirements, manufacturing preparation and commercial planning.', g: 'Is there a viable path to market?', p: 'Suppliers and manufacturing: Arrow Electronics and Laritech.' },
      { t: 'Commercialize', b: 'Choose the right path for each device: licensing, product sales, a new venture or co-development with an industry partner.', g: 'Outcome: the device leaves the studio.', p: 'Device companies, investors and commercialization partners.' }
    ];
    var total = document.getElementById('stage-total');
    if (total) total.textContent = (stages.length < 10 ? '0' : '') + stages.length;
    var monitor = document.getElementById('monitor');
    var svg = monitor.querySelector('svg'), labels = monitor.querySelector('.monitor-labels');
    function mk(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; }

    var grid = mk('g', { class: 'monitor-grid' }, svg);
    for (var gx = 0; gx <= 1000; gx += 50) mk('line', { x1: gx, y1: 0, x2: gx, y2: 300 }, grid);
    for (var gy = 0; gy <= 300; gy += 50) mk('line', { x1: 0, y1: gy, x2: 1000, y2: gy }, grid);

    // One P-QRS-T complex per stage, then a steady line to Patients
    var base = 200, pts = [[0, base]], peaks = [];
    stages.forEach(function (s, i) {
      var x = 40 + i * Math.floor(880 / stages.length);
      pts.push([x, base], [x + 12, base - 12], [x + 24, base], [x + 40, base], [x + 47, base + 18], [x + 58, 40], [x + 69, base + 46], [x + 80, base], [x + 100, base - 20], [x + 122, base]);
      peaks.push([x + 58, 40]);
    });
    pts.push([1000, base]);
    var path = mk('path', { d: 'M' + pts.map(function (q) { return q[0] + ' ' + q[1]; }).join(' L'), class: 'trace' }, svg);
    var endDot = mk('circle', { cx: 992, cy: base, r: 6, class: 'trace-end', opacity: 0 }, svg);
    var blip = mk('circle', { r: 4.5, class: 'blip', opacity: 0 }, svg);
    var len = path.getTotalLength();
    var peakAt = peaks.map(function (p) {
      var best = 0, bd = 1e9;
      for (var s = 0; s <= len; s += 2) { var q = path.getPointAtLength(s), dd = Math.abs(q.x - p[0]) + Math.abs(q.y - p[1]); if (dd < bd) { bd = dd; best = s; } }
      return best;
    });
    var dots = peaks.map(function (p) { return mk('circle', { cx: p[0], cy: p[1], r: 5.5, class: 'peak' }, svg); });

    var btns = stages.map(function (s, i) {
      var b = document.createElement('button');
      b.className = 'stage-btn'; b.type = 'button'; b.id = 'stage-tab-' + i;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'stage-panel');
      b.textContent = s.t;
      b.style.left = (peaks[i][0] / 10) + '%';
      b.style.top = 'calc(' + (peaks[i][1] / 300 * 100) + '% - 14px)';
      b.addEventListener('click', function () { select(i, false); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % stages.length, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select((i + stages.length - 1) % stages.length, true); }
      });
      labels.appendChild(b); return b;
    });
    var endLabel = document.createElement('span');
    endLabel.className = 'end-label'; endLabel.textContent = 'Patients';
    endLabel.style.left = '99%'; endLabel.style.top = 'calc(' + (base / 300 * 100) + '% + 14px)';
    labels.appendChild(endLabel);

    var $ = function (id) { return document.getElementById(id); };
    function select(i, focus) {
      btns.forEach(function (b, j) { b.classList.toggle('active', i === j); b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      dots.forEach(function (c, j) { c.classList.toggle('active', i === j); });
      var a = $('panel-a'), b = $('panel-b'); a.classList.add('out'); b.classList.add('out');
      setTimeout(function () {
        var s = stages[i];
        $('stage-num').textContent = '0' + (i + 1); $('stage-title').textContent = s.t; $('stage-body').textContent = s.b;
        $('stage-gate').textContent = s.g; $('stage-partners').textContent = s.p;
        a.classList.remove('out'); b.classList.remove('out');
      }, reduce ? 0 : 160);
      if (focus) btns[i].focus();
    }

    var raf = null;
    function showAll() {
      dots.forEach(function (c) { c.classList.add('on'); }); btns.forEach(function (b) { b.classList.add('on'); });
      endLabel.classList.add('on'); endDot.setAttribute('opacity', 1);
    }
    function sweep() {
      if (reduce) return;
      var t0 = null, dur = 4200;
      blip.setAttribute('opacity', 1);
      function f(ts) { if (!t0) t0 = ts; var q = path.getPointAtLength(((ts - t0) % dur) / dur * len); blip.setAttribute('cx', q.x); blip.setAttribute('cy', q.y); raf = requestAnimationFrame(f); }
      raf = requestAnimationFrame(f);
    }
    function draw() {
      if (reduce) { showAll(); return; }
      path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
      var t0 = null, dur = 3000;
      function f(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / dur), drawn = len * k;
        path.style.strokeDashoffset = len - drawn;
        peakAt.forEach(function (at, i) { if (at <= drawn) { dots[i].classList.add('on'); btns[i].classList.add('on'); } });
        if (k < 1) raf = requestAnimationFrame(f); else { path.style.strokeDasharray = 'none'; showAll(); sweep(); }
      }
      raf = requestAnimationFrame(f);
    }

    select(0, false);
    // Labels and peaks are visible at rest; the trace draws itself when the section first scrolls into view
    showAll();
    if (!reduce && 'IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { seen.disconnect(); draw(); }
      }, { threshold: 0.35 });
      seen.observe(monitor);
    } else { sweep(); }
  })();

  // Audience links preselect the contact form role
  var role = document.getElementById('role');
  document.querySelectorAll('[data-role]').forEach(function (a) {
    a.addEventListener('click', function () { role.value = a.getAttribute('data-role'); });
  });

  // Contact form — not yet connected to a backend.
  // TODO: point this at a form service or HubSpot form before launch.
  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { status.textContent = 'Please add your name, a valid email, and a short note.'; return; }
    status.textContent = 'Thanks—this form isn’t connected yet. (Draft site.)';
    form.reset();
  });
})();
