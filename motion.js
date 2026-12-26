// The movement on the home page: things rise in as you scroll, the categories light up,
// the map draws itself and its river flows, the chrome block opens out, and buttons follow the pointer.
//
// The page works without this file. Nothing is hidden unless this script is running, and it
// does nothing for people who have "Reduce motion" turned on in their phone or computer.
// It never takes over scrolling. The matching styles are under "Motion" in style.css.

(function () {
  if (!window.IntersectionObserver || !window.matchMedia) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var root = document.documentElement;
  root.classList.add('motion');
  document.addEventListener('DOMContentLoaded', start);

  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function clamp(n) { return Math.max(0, Math.min(1, n)); }

  function start() {
    revealOnScroll();
    followScroll();
    smoothFaq();
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) followPointer();
  }

  // 1. Things rise in the first time they come on screen, one after another inside a group.
  function revealOnScroll() {
    var items = all(
      '.section h2, .section .soft, .intro, .steps li, .inside-lead > div, .facts > div, .next > div, ' +
      '.org h2, .org p, .org li, .org .btn-row, .suggest, #suggest .waitlist-msg, .faq details, ' +
      '.app-icon, #join .waitlist, #join .waitlist-msg, .follow'
    );
    items.forEach(function (el) {
      el.classList.add('rise');
      var place = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--wait', Math.min(place, 5) * 70 + 'ms');
    });

    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Also show anything already above the screen, for example after jumping down with a link.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        watcher.unobserve(entry.target);
        entry.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { watcher.observe(el); });

    // The shine on the chrome block only moves while the block is on screen.
    var org = document.querySelector('.org');
    if (org) new IntersectionObserver(function (entries) {
      org.classList.toggle('live', entries[entries.length - 1].isIntersecting);
    }).observe(org);

    // The river draws itself, then the pins drop in.
    var map = document.querySelector('.map');
    if (!map) return;
    map.querySelector('.map-river').setAttribute('pathLength', '1');
    [map.querySelectorAll('[class^="pin-"] path'), map.querySelectorAll('.pin-dot circle')].forEach(function (set) {
      set.forEach(function (el, i) { el.style.setProperty('--i', i); });
    });
    flowRiver(map);
    new IntersectionObserver(function (entries, self) {
      if (!entries[entries.length - 1].isIntersecting) return;
      self.disconnect();
      map.classList.add('in');
    }, { threshold: 0.35 }).observe(map);

    // The river only flows while the map is on screen, so it never uses battery for nothing.
    new IntersectionObserver(function (entries) {
      map.classList.toggle('live', entries[entries.length - 1].isIntersecting);
    }).observe(map);
  }

  // Chrome light runs down the river, over and over. Each pin hops and sends out a ring as it passes.
  function flowRiver(map) {
    var river = map.querySelector('.map-river');
    var after = river.nextSibling;
    function addLine(name) {
      var line = river.cloneNode();
      line.setAttribute('class', name);
      return river.parentNode.insertBefore(line, after);
    }
    addLine('ripple ripple-a');
    addLine('ripple ripple-b');
    // The light is 28 see-through lines on top of each other, each shorter and thinner than the last,
    // so it's bright at the front and fades out behind.
    for (var layer = 0; layer < 28; layer++) {
      var near = layer / 27;
      var line = addLine('light');
      line.style.setProperty('--len', (0.32 - 0.29 * Math.pow(near, 0.8)).toFixed(3));
      line.style.strokeWidth = 37 - 29 * near;
      line.style.setProperty('--shine', (0.035 + 0.17 * near * near * near).toFixed(3));
    }

    // How far along the river each pin is, from 0 to 1, so it moves at the right moment.
    var length = river.getTotalLength();
    var spots = [];
    for (var n = 0; n <= 100; n++) spots.push(river.getPointAtLength(length * n / 100));
    var dots = map.querySelectorAll('.pin-dot circle');
    map.querySelectorAll('.pin-meet path, .pin-run path, .pin-on path').forEach(function (pin, i) {
      var x = dots[i].cx.baseVal.value;
      var tip = dots[i].cy.baseVal.value + 44;
      var best = 0;
      spots.forEach(function (spot, n) {
        if (Math.hypot(spot.x - x, spot.y - tip) < Math.hypot(spots[best].x - x, spots[best].y - tip)) best = n;
      });
      var ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      ring.setAttribute('class', 'ring');
      ring.setAttribute('cx', x);
      ring.setAttribute('cy', tip);
      ring.setAttribute('rx', 30);
      ring.setAttribute('ry', 13);
      river.parentNode.insertBefore(ring, after);
      [pin, dots[i], ring].forEach(function (el) { el.style.setProperty('--at', best / 100); });
    });
  }

  // 2. Movement tied to the scroll position. Each value glides to its target, so a clunky mouse
  //    wheel still looks smooth. The loop stops as soon as everything has settled.
  function followScroll() {
    var parts = [];
    function add(el, name, target) { if (el) parts.push({ el: el, name: name, target: target, now: null }); }

    var hero = document.querySelector('.hero');
    add(hero, '--away', function () { return clamp(scrollY / hero.offsetHeight); });

    all('.cats li').forEach(function (li) {
      add(li, '--lit', function () {
        var box = li.getBoundingClientRect();
        return clamp((innerHeight * (0.92 - 0.14 * box.left / innerWidth) - box.top) / (innerHeight * 0.22));
      });
    });

    var org = document.querySelector('.org');
    add(org, '--open', function () {
      return clamp((innerHeight * 0.92 - org.getBoundingClientRect().top) / (innerHeight * 0.58));
    });

    var running = false;
    function frame() {
      var moving = false;
      // Read every position first, then write, so the browser only lays the page out once.
      var targets = parts.map(function (part) { return part.target(); });
      parts.forEach(function (part, i) {
        if (part.now === targets[i]) return;
        var gap = part.now === null ? 0 : targets[i] - part.now;
        part.now = Math.abs(gap) < 0.002 ? targets[i] : part.now + gap * 0.16;
        if (part.now !== targets[i]) moving = true;
        part.el.style.setProperty(part.name, part.now.toFixed(4));
      });
      running = moving;
      if (moving) requestAnimationFrame(frame);
    }
    function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    frame();
  }

  // 3. FAQ answers slide open and shut. Clicking again halfway through turns it around.
  function smoothFaq() {
    all('.faq details').forEach(function (box) {
      var summary = box.querySelector('summary');
      var slide = null;
      if (!box.animate) return;
      summary.addEventListener('click', function (event) {
        event.preventDefault();
        var from = box.offsetHeight;
        var closing = box.open && !box.classList.contains('closing');
        if (slide) slide.cancel();
        box.open = true;
        box.classList.toggle('closing', closing);
        var edge = box.offsetHeight - box.clientHeight;
        var to = closing ? summary.offsetHeight + edge : box.offsetHeight;
        box.style.overflow = 'hidden';
        slide = box.animate({ height: [from + 'px', to + 'px'] }, { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        slide.onfinish = function () {
          slide = null;
          if (closing) box.open = false;
          box.classList.remove('closing');
          box.style.overflow = '';
        };
      });
    });
  }

  // 4. With a mouse: buttons lean towards the pointer with a soft light under it, and the phone tilts.
  function followPointer() {
    all('.btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (event) {
        var box = btn.getBoundingClientRect();
        var x = (event.clientX - box.left) / box.width;
        var y = (event.clientY - box.top) / box.height;
        btn.style.setProperty('--x', x * 100 + '%');
        btn.style.setProperty('--y', y * 100 + '%');
        btn.style.setProperty('--lean', (x - 0.5) * 8 + 'px ' + ((y - 0.5) * 6 - 2) + 'px');
      });
      btn.addEventListener('pointerleave', function () { btn.style.removeProperty('--lean'); });
    });

    var hero = document.querySelector('.hero');
    var phone = document.querySelector('.phone');
    if (!hero || !phone) return;
    hero.addEventListener('pointermove', function (event) {
      var box = phone.getBoundingClientRect();
      phone.style.setProperty('--turn', clamp((event.clientX - box.left - box.width / 2) / innerWidth + 0.5) * 16 - 8 + 'deg');
      phone.style.setProperty('--nod', 3 - clamp(event.clientY / innerHeight) * 6 + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      phone.style.removeProperty('--turn');
      phone.style.removeProperty('--nod');
    });
  }
})();
