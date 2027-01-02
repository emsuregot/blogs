/* ==========================================================================
   A little pond behind the page. A few fish swim about. Click or tap on an empty
   spot and a bubble appears: after a moment a fish notices it, swims over and eats it.

   One file for every page and every site (blog, notes, now). A rare golden fish, glowing, visits some of the time and goes soft
   when it swims behind text.  Settings, all optional,
   in content.js:   const pond = { fish: 3, gold: 0.4 };   (gold: chance per visit, 0 to 1, or false for never)      (use  const pond = false;  to turn it off)
   Visitors can switch the fish off with the small button in the bottom corner.
   ========================================================================== */
(function () {
  if (window.__pond) { return; }

  var settings = window.pondOptions && typeof window.pondOptions === "object" ? window.pondOptions : {};
  var motion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  if (motion && motion.matches) { return; }

  var KEY = "pond-off";
  var count = Math.max(1, Math.min(8, Number(settings.fish) || (window.innerWidth < 600 ? 2 : 3)));
  var enabled = true;

  try { enabled = localStorage.getItem(KEY) !== "1"; } catch (error) {}

  var canvas = document.createElement("canvas");
  var ctx = canvas.getContext("2d");
  var goldCanvas = document.createElement("canvas");
  var goldCtx = goldCanvas.getContext("2d");
  var mainCtx = ctx;
  var softCanvas = document.createElement("canvas");
  var softCtx = softCanvas.getContext("2d");
  var SOFT = 0.28;
  var sparks = [];
  var textBoxes = [];
  var boxesAt = 0;
  var fishes = [];
  var bubbles = [];
  var pops = [];
  var width = 0;
  var height = 0;
  var last = 0;
  var gap = 0;
  // Weaker phones and laptops draw 30 times a second instead of 60, which looks the same for slow fish.
  var weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4) || window.matchMedia("(pointer: coarse)").matches;
  var minGap = weak ? 30 : 15;

  window.__pond = { fishes: fishes, bubbles: bubbles, summonGold: function () { summonGold(); } };

  /* ---------- Look ---------- */

  var PALETTES = [
    { body: "#f28a3b", spot: "#fff1dc", spot2: "#d9462b", fin: "rgba(255,176,98,0.78)" },
    { body: "#f6ecd9", spot: "#ee7d2e", spot2: "#d9382a", fin: "rgba(255,242,224,0.85)" },
    { body: "#f5a449", spot: "#1f1b1a", spot2: "#fff6e8", fin: "rgba(255,190,120,0.78)" },
    { body: "#e9573f", spot: "#fff1dc", spot2: "#7d2318", fin: "rgba(255,130,100,0.75)" }
  ];

  // The rare one.
  var GOLD = { body: "#ffcf3a", spot: "#fff2b3", spot2: "#ffae0d", fin: "rgba(255,223,110,0.85)" };

  var style = document.createElement("style");

  style.textContent =
    ".pond-canvas{position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;pointer-events:none}" +
    // The golden fish goes soft and faint when it swims behind text, so the words stay easy to read.
    ".pond-gold{transition:filter .7s ease,opacity .7s ease}" +
    ".pond-gold.is-soft{filter:blur(8px);opacity:.5}" +
    ".pond-toggle{position:fixed;right:14px;bottom:14px;z-index:6;display:grid;place-items:center;width:34px;height:34px;padding:0;" +
    "border:1px solid var(--border,#ddd);border-radius:50%;background:var(--bg,#fff);color:var(--muted,#777);cursor:pointer}" +
    ".pond-toggle:hover{border-color:var(--text,#222);color:var(--text,#222)}" +
    ".pond-toggle svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}" +
    ".pond-toggle.is-off svg{opacity:.45}" +
    "@media print{.pond-canvas,.pond-toggle{display:none}}";

  var button = document.createElement("button");

  button.type = "button";
  button.className = "pond-toggle";
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c3-5 8-6 12-3l3-3v12l-3-3c-4 3-9 2-12-3z"/><circle cx="8" cy="11" r="0.8" fill="currentColor"/></svg>';

  function paintButton() {
    var label = enabled ? "Hide the fish" : "Show the fish";

    button.classList.toggle("is-off", !enabled);
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  button.addEventListener("click", function () {
    enabled = !enabled;

    try { localStorage.setItem(KEY, enabled ? "0" : "1"); } catch (error) {}

    paintButton();
    syncPond();
  });

  /* ---------- Where the fish may swim ---------- */

  // Not in the editor. And on pages with a sidebar, only the part to the right of it.
  function inEditor() {
    return /^#\/write/.test(window.location.hash);
  }

  function bounds() {
    var side = document.getElementById("sidebar");
    var left = 0;

    if (side && window.innerWidth > 860 && getComputedStyle(side).display !== "none") {
      left = Math.max(0, side.getBoundingClientRect().right);
    }

    return { left: left, top: 0, right: width, bottom: height };
  }

  function resize() {
    var ratio = Math.min(1.5, window.devicePixelRatio || 1);

    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    mainCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    softCanvas.width = Math.max(1, Math.round(width * SOFT));
    softCanvas.height = Math.max(1, Math.round(height * SOFT));
  }

  /* ---------- Fish ---------- */

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeFish(index) {
    var b = bounds();
    var size = rand(70, 105);

    return {
      x: rand(b.left + 60, Math.max(b.left + 61, b.right - 60)),
      y: rand(80, Math.max(81, b.bottom - 80)),
      a: rand(0, Math.PI * 2),
      speed: 40,
      size: size,
      phase: rand(0, 6),
      turn: 0,
      palette: PALETTES[index % PALETTES.length],
      goal: null,
      retarget: 0,
      bubble: null,
      rest: 0,
      gulp: 0
    };
  }

  // The golden fish swims in from a side, stays a while, then swims out again.
  function summonGold() {
    if (fishes.some(function (fish) { return fish.gold; })) { return; }

    var b = bounds();
    var fromLeft = Math.random() < 0.5;
    var gold = makeFish(0);

    gold.gold = true;
    gold.palette = GOLD;
    gold.size = 135;
    gold.x = fromLeft ? b.left - 120 : b.right + 120;
    gold.y = rand(150, Math.max(151, b.bottom - 150));
    gold.a = fromLeft ? 0 : Math.PI;
    gold.free = true;
    gold.life = rand(40, 60);
    gold.goal = { x: (b.left + b.right) / 2 + rand(-200, 200), y: rand(150, Math.max(151, b.bottom - 150)) };
    gold.retarget = 6;
    fishes.push(gold);
  }

  function pickGoal(fish, b) {
    var margin = 50;

    fish.goal = { x: rand(b.left + margin, Math.max(b.left + margin + 1, b.right - margin)), y: rand(margin, Math.max(margin + 1, b.bottom - margin)) };
    fish.retarget = rand(4, 9);
  }

  function angleDiff(to, from) {
    var d = to - from;

    while (d > Math.PI) { d -= Math.PI * 2; }
    while (d < -Math.PI) { d += Math.PI * 2; }

    return d;
  }

  function updateFish(fish, dt, now) {
    var b = bounds();
    var chasing = fish.bubble && !fish.bubble.gone;

    if (fish.gold) {
      fish.life -= dt;

      // Time to leave: head for the nearest side and go.
      if (fish.life <= 0 && !fish.leaving) {
        fish.leaving = true;
        fish.free = true;
        fish.goal = { x: fish.x < (b.left + b.right) / 2 ? b.left - 400 : b.right + 400, y: fish.y + rand(-80, 80) };
        fish.retarget = 99;
        fish.bubble = null;
      }

      // Inside the page now: the usual edges apply.
      if (fish.free && !fish.leaving && fish.x > b.left + 80 && fish.x < b.right - 80) { fish.free = false; }
    }

    if (fish.bubble && fish.bubble.gone) { fish.bubble = null; }

    // Claim the nearest bubble that has been noticed, if not busy.
    if (!fish.bubble && fish.rest <= 0 && !fish.leaving) {
      var best = null;
      var bestD = Infinity;

      bubbles.forEach(function (bubble) {
        if (!bubble.claimed && now >= bubble.noticeAt) {
          var d = Math.hypot(bubble.x - fish.x, bubble.y - fish.y);

          if (d < bestD) { best = bubble; bestD = d; }
        }
      });

      if (best) {
        best.claimed = fish;
        fish.bubble = best;
        chasing = true;
      }
    }

    fish.retarget -= dt;

    if (!fish.leaving && (!fish.goal || fish.retarget <= 0 || Math.hypot(fish.goal.x - fish.x, fish.goal.y - fish.y) < 36)) {
      pickGoal(fish, b);
    }

    var target = chasing ? fish.bubble : fish.goal;
    var want = Math.atan2(target.y - fish.y, target.x - fish.x);
    var maxTurn = (chasing ? 4 : 1.9) * dt;
    var diff = angleDiff(want, fish.a);
    var step = Math.max(-maxTurn, Math.min(maxTurn, diff));

    fish.a += step;
    fish.turn += (step / Math.max(dt, 0.001) - fish.turn) * Math.min(1, dt * 6);

    var wantSpeed = fish.rest > 0 ? 10 : chasing ? (fish.gold ? 130 : 170) : fish.gold ? (fish.free ? 55 : 34 + 8 * Math.sin(now / 2300 + fish.phase)) : 42 + 14 * Math.sin(now / 1900 + fish.phase);

    fish.speed += (wantSpeed - fish.speed) * Math.min(1, dt * 2.5);
    fish.x += Math.cos(fish.a) * fish.speed * dt;
    fish.y += Math.sin(fish.a) * fish.speed * dt;
    fish.phase += dt * (3.2 + fish.speed * 0.045);
    fish.rest = Math.max(0, fish.rest - dt);
    fish.gulp = Math.max(0, fish.gulp - dt);

    // Turn back from the edges, softly.
    var m = 30;

    if (fish.free) { m = -9999; }

    if (fish.x < b.left + m) { fish.a += angleDiff(0, fish.a) * Math.min(1, dt * 3); }
    if (fish.x > b.right - m) { fish.a += angleDiff(Math.PI, fish.a) * Math.min(1, dt * 3); }
    if (fish.y < m) { fish.a += angleDiff(Math.PI / 2, fish.a) * Math.min(1, dt * 3); }
    if (fish.y > b.bottom - m) { fish.a += angleDiff(-Math.PI / 2, fish.a) * Math.min(1, dt * 3); }

    if (!fish.free) {
      fish.x = Math.max(b.left - 40, Math.min(b.right + 40, fish.x));
    }

    fish.y = Math.max(-20, Math.min(b.bottom + 20, fish.y));

    // The mouth reaches the bubble: eat it.
    if (chasing && !fish.bubble.gone && Math.hypot(fish.bubble.x - fish.x, fish.bubble.y - fish.y) < fish.size * 0.16 + fish.bubble.r) {
      fish.bubble.gone = true;
      pops.push({ x: fish.bubble.x, y: fish.bubble.y, t: 0 });
      fish.bubble = null;
      fish.rest = rand(0.5, 0.9);
      fish.gulp = 0.4;
      fish.retarget = 0;
    }
  }

  function darkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function drawFish(fish, shadow) {
    var N = 14;
    var len = fish.size;
    var dx = Math.cos(fish.a);
    var dy = Math.sin(fish.a);
    var nx = -dy;
    var ny = dx;
    var swim = Math.min(1.2, 0.45 + fish.speed / 120);
    var bend = Math.max(-1.2, Math.min(1.2, fish.turn * 0.35));
    var spine = [];
    var i;

    for (i = 0; i < N; i++) {
      var t = i / (N - 1);
      var s = t * len;
      var sway = Math.sin(fish.phase - t * 3.2) * len * 0.075 * swim * (0.2 + 0.8 * t);
      var curve = -bend * len * 0.3 * t * t;
      var lateral = sway + curve;

      spine.push({ x: fish.x - dx * s * (1 - Math.abs(bend) * 0.05) + nx * lateral, y: fish.y - dy * s * (1 - Math.abs(bend) * 0.05) + ny * lateral, t: t });
    }

    function widthAt(t) {
      var head = Math.min(1, t / 0.22);
      var w = t < 0.22 ? Math.pow(Math.sin(head * Math.PI / 2), 0.55) : 1 - Math.pow((t - 0.22) / 0.78, 1.5) * 0.82;

      return len * 0.15 * w * (fish.gulp > 0 && t < 0.2 ? 1.12 : 1);
    }

    var left = [];
    var right = [];

    spine.forEach(function (p, index) {
      var a = spine[Math.max(0, index - 1)];
      var c = spine[Math.min(N - 1, index + 1)];
      var tx = c.x - a.x;
      var ty = c.y - a.y;
      var tl = Math.hypot(tx, ty) || 1;
      var px = -ty / tl;
      var py = tx / tl;
      var w = widthAt(p.t);

      p.px = px; p.py = py; p.w = w; p.tx = tx / tl; p.ty = ty / tl;
      left.push({ x: p.x + px * w, y: p.y + py * w });
      right.push({ x: p.x - px * w, y: p.y - py * w });
    });

    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(left[0].x, left[0].y);

      for (i = 1; i < N; i++) { ctx.lineTo(left[i].x, left[i].y); }
      for (i = N - 1; i >= 0; i--) { ctx.lineTo(right[i].x, right[i].y); }

      ctx.closePath();
    }

    if (shadow) {
      ctx.save();
      ctx.translate(7, 11);
      bodyPath();
      ctx.fillStyle = "rgba(20,30,40,0.10)";
      ctx.fill();
      ctx.restore();
      return;
    }

    var pal = fish.palette;
    var end = spine[N - 1];

    if (fish.gold) {
      // A warm glow around the whole fish, breathing slowly.
      var mid = spine[5];
      var pulse = 0.85 + 0.15 * Math.sin(performance.now() / 600);
      var glow = ctx.createRadialGradient(mid.x, mid.y, len * 0.05, mid.x, mid.y, len * 1.25 * pulse);

      glow.addColorStop(0, "rgba(255,214,90,0.55)");
      glow.addColorStop(0.45, "rgba(255,190,60,0.22)");
      glow.addColorStop(1, "rgba(255,180,40,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, len * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "rgba(255,196,50,0.95)";
      ctx.shadowBlur = 22;
    }
    var back = { x: end.tx, y: end.ty };
    var flick = Math.sin(fish.phase - 3.2 + 0.7) * 0.5 * swim;
    var cs = Math.cos(flick);
    var sn = Math.sin(flick);
    var fx = back.x * cs - back.y * sn;
    var fy = back.x * sn + back.y * cs;
    var fnx = -fy;
    var fny = fx;
    var fl = len * 0.34;
    var we = end.w + len * 0.01;

    // tail fin
    ctx.beginPath();
    ctx.moveTo(end.x + end.px * we, end.y + end.py * we);
    ctx.quadraticCurveTo(end.x + fx * fl * 0.55 + fnx * fl * 0.62, end.y + fy * fl * 0.55 + fny * fl * 0.62, end.x + fx * fl + fnx * fl * 0.5, end.y + fy * fl + fny * fl * 0.5);
    ctx.lineTo(end.x + fx * fl * 0.68, end.y + fy * fl * 0.68);
    ctx.lineTo(end.x + fx * fl - fnx * fl * 0.5, end.y + fy * fl - fny * fl * 0.5);
    ctx.quadraticCurveTo(end.x + fx * fl * 0.55 - fnx * fl * 0.62, end.y + fy * fl * 0.55 - fny * fl * 0.62, end.x - end.px * we, end.y - end.py * we);
    ctx.closePath();
    ctx.fillStyle = pal.fin;
    ctx.fill();

    // side fins
    var fin = spine[3];
    var flap = 0.75 + 0.25 * Math.sin(fish.phase * 0.9);

    [-1, 1].forEach(function (side) {
      var ang = Math.atan2(fin.ty, fin.tx) + side * (0.55 + 0.25 * flap);

      ctx.save();
      ctx.translate(fin.x + fin.px * fin.w * 0.9 * side, fin.y + fin.py * fin.w * 0.9 * side);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(len * 0.1, 0, len * 0.13, len * 0.045, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.fin;
      ctx.fill();
      ctx.restore();
    });

    // body
    bodyPath();
    ctx.fillStyle = pal.body;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";

    // patches
    [[4, 0.55, pal.spot], [6, 0.7, pal.spot2], [8, 0.5, pal.spot], [10, 0.4, pal.spot2]].forEach(function (spec, k) {
      var p = spine[spec[0]];
      var off = (k % 2 ? 1 : -1) * p.w * 0.25;

      ctx.beginPath();
      ctx.ellipse(p.x + p.px * off, p.y + p.py * off, p.w * spec[1] * 1.3, p.w * spec[1], Math.atan2(p.ty, p.tx), 0, Math.PI * 2);
      ctx.fillStyle = spec[2];
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // eyes
    var head = spine[1];

    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.arc(head.x + head.px * head.w * 0.62 * side - head.tx * 0, head.y + head.py * head.w * 0.62 * side, len * 0.024, 0, Math.PI * 2);
      ctx.fillStyle = "#1b1514";
      ctx.fill();
    });
  }

  /* ---------- Bubbles ---------- */

  function addBubble(x, y) {
    if (bubbles.length >= 6) {
      bubbles.shift().gone = true;
    }

    bubbles.push({ x: x, y: y, r: 7, born: performance.now(), noticeAt: performance.now() + rand(700, 1700), claimed: null, seed: rand(0, 6), gone: false });
  }

  function drawBubble(bubble, now) {
    var pulse = 1 + 0.06 * Math.sin(now / 280 + bubble.seed);
    var r = bubble.r * pulse;

    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(170,215,240,0.32)";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(110,165,205,0.85)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bubble.x - r * 0.35, bubble.y - r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();
  }

  document.addEventListener("click", function (event) {
    if (!enabled || inEditor() || document.hidden) { return; }

    var target = event.target;

    if (target && target.closest && target.closest("a,button,input,textarea,select,summary,label,video,iframe,canvas,[contenteditable],.lightbox,.share,.toc,.pond-toggle")) { return; }

    try { if (String(window.getSelection()).length > 0) { return; } } catch (error) {}

    if (event.clientX < bounds().left) { return; }

    addBubble(event.clientX, event.clientY);
  });

  /* ---------- Loop ---------- */

  var pending = 0;
  function syncPond() {
    const editor = inEditor() || (motion && motion.matches);
    const paused = editor || document.hidden || !enabled;
    button.style.display = editor ? "none" : "";
    canvas.style.display = paused ? "none" : "";
    if (paused) {
      cancelAnimationFrame(pending);
      pending = 0;
      goldCanvas.style.display = "none";
    } else if (!pending) {
      last = performance.now();
      pending = requestAnimationFrame(frame);
    }
  }

  function frame(now) {
    pending = 0;
    if (!enabled || inEditor() || document.hidden) { syncPond(); return; }
    pending = requestAnimationFrame(frame);
    // Skip frames when running faster than needed.
    if (now - last < minGap) { return; }

    const goldDisplay = fishes.some(fish => fish.gold) ? "" : "none";
    if (goldCanvas.style.display !== goldDisplay) goldCanvas.style.display = goldDisplay;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);

    last = now;

    if (canvas.width !== Math.round(window.innerWidth * Math.min(1.5, window.devicePixelRatio || 1))) { resize(); }

    bubbles.forEach(function (bubble) {
      bubble.y -= 4 * dt;
      bubble.x += Math.sin(now / 900 + bubble.seed) * 6 * dt;

      if (now - bubble.born > 30000) { bubble.gone = true; pops.push({ x: bubble.x, y: bubble.y, t: 0 }); }
    });

    for (var k = bubbles.length - 1; k >= 0; k--) {
      if (bubbles[k].gone) { bubbles.splice(k, 1); }
    }

    fishes.forEach(function (fish) { updateFish(fish, dt, now); });

    // The golden fish is gone once it has swum out of sight.
    for (var g = fishes.length - 1; g >= 0; g--) {
      var f = fishes[g];

      if (f.gold && f.leaving && (f.x < bounds().left - 250 || f.x > width + 250)) { fishes.splice(g, 1); }
    }

    ctx.clearRect(0, 0, width, height);

    // Fish that pass under the text go soft: a little blur and less opacity, tuned to the theme.
    refreshTextBoxes(now);

    var dark = darkTheme();

    var anySoft = false;

    fishes.forEach(function (fish) {
      if (fish.gold) { return; }

      var target = overText(fish) && !document.body.classList.contains("is-home") ? 1 : 0;

      fish.soft = (fish.soft || 0) + (target - (fish.soft || 0)) * Math.min(1, dt * 5);

      if (fish.soft > 0.03) {
        anySoft = true;
        return;
      }

      if (!dark) { drawFish(fish, true); }

      drawFish(fish, false);
    });

    // Fish under the text are drawn small and scaled up: a cheap blur that works in every browser.
    if (anySoft) {
      softCtx.setTransform(1, 0, 0, 1, 0, 0);
      softCtx.clearRect(0, 0, softCanvas.width, softCanvas.height);

      fishes.forEach(function (fish) {
        if (fish.gold || fish.soft <= 0.03) { return; }

        ctx = softCtx;
        softCtx.setTransform(SOFT, 0, 0, SOFT, 0, 0);
        softCtx.globalAlpha = 1;
        drawFish(fish, false);
        ctx = mainCtx;

        softCtx.setTransform(1, 0, 0, 1, 0, 0);
        mainCtx.save();
        mainCtx.globalAlpha = 1 - fish.soft * (dark ? 0.5 : 0.45);
        mainCtx.imageSmoothingEnabled = true;
        mainCtx.imageSmoothingQuality = "high";
        mainCtx.drawImage(softCanvas, 0, 0, width, height);
        mainCtx.restore();
        softCtx.clearRect(0, 0, softCanvas.width, softCanvas.height);
      });
    }

    bubbles.forEach(function (bubble) { drawBubble(bubble, now); });
    drawGold(dt, now);

    pops = pops.filter(function (pop) { return pop.t < 0.4; });
    pops.forEach(function (pop) {
      pop.t += dt;

      ctx.beginPath();
      ctx.arc(pop.x, pop.y, 7 + pop.t * 60, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(110,165,205," + (0.8 * (1 - pop.t / 0.4)).toFixed(2) + ")";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
  }

  /* ---------- The golden fish: its own layer, so it can go soft over the text ---------- */

  function refreshTextBoxes(now) {
    if (now - boxesAt < 700) { return; }

    boxesAt = now;
    textBoxes = [];

    Array.prototype.forEach.call(document.querySelectorAll("main p, main h1, main h2, main h3, main h4, main li, main pre, main td, main figure, main img, main video, main .meta, main .post-card, main input, main textarea, .home-links a, .home-lines p, .toc, .signup-block"), function (el) {
      var r = el.getBoundingClientRect();

      if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < height) { textBoxes.push(r); }
    });
  }

  function overText(fish) {
    var reach = fish.size * 0.55 + 14;
    var cx = fish.x - Math.cos(fish.a) * fish.size * 0.5;
    var cy = fish.y - Math.sin(fish.a) * fish.size * 0.5;

    return textBoxes.some(function (r) {
      return cx > r.left - reach && cx < r.right + reach && cy > r.top - reach && cy < r.bottom + reach;
    });
  }

  function drawGold(dt, now) {
    var golds = fishes.filter(function (fish) { return fish.gold; });

    if (!golds.length) {
      // No golden fish about: its big layer isn't kept in memory.
      if (goldCanvas.width > 1) { goldCanvas.width = 1; goldCanvas.height = 1; }

      return;
    }

    if (goldCanvas.width !== canvas.width) {
      goldCanvas.width = canvas.width;
      goldCanvas.height = canvas.height;
      goldCtx.setTransform(canvas.width / width, 0, 0, canvas.width / width, 0, 0);
    }

    goldCtx.clearRect(0, 0, width, height);

    refreshTextBoxes(now);
    goldCanvas.classList.toggle("is-soft", !document.body.classList.contains("is-home") && golds.some(overText));

    ctx = goldCtx;
    golds.forEach(function (fish) {
      drawFish(fish, false);

      // a few sparkles drifting off it
      if (Math.random() < dt * 14) {
        sparks.push({ x: fish.x + rand(-fish.size * 0.5, fish.size * 0.2), y: fish.y + rand(-22, 22), t: 0, life: rand(0.9, 1.6), r: rand(1.4, 3) });
      }
    });
    ctx = mainCtx;

    sparks = sparks.filter(function (spark) { return spark.t < spark.life; });
    sparks.forEach(function (spark) {
      spark.t += dt;
      spark.y -= 10 * dt;

      var a = Math.sin((spark.t / spark.life) * Math.PI);

      goldCtx.beginPath();
      goldCtx.arc(spark.x, spark.y, spark.r, 0, Math.PI * 2);
      goldCtx.fillStyle = "rgba(255,232,140," + (0.9 * a).toFixed(2) + ")";
      goldCtx.fill();
    });
  }

  // Rare: only some visits get a golden fish at all, and it comes a while after the page opens.
  function planGold() {
    var chance = typeof settings.gold === "number" ? settings.gold : 0.4;

    if (settings.gold === false || Math.random() > chance) { return; }

    setTimeout(function () { if (enabled && !inEditor() && !document.hidden) { summonGold(); } }, rand(20, 70) * 1000);
  }

  function start() {
    document.head.appendChild(style);
    canvas.className = "pond-canvas";
    canvas.setAttribute("aria-hidden", "true");
    goldCanvas.className = "pond-canvas pond-gold";
    goldCanvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(goldCanvas, document.body.firstChild);
    document.body.insertBefore(canvas, document.body.firstChild);
    document.body.appendChild(button);
    paintButton();
    resize();
    window.addEventListener("resize", resize);

    for (var i = 0; i < count; i++) { fishes.push(makeFish(i)); }

    if (motion && motion.addEventListener) motion.addEventListener("change", syncPond);
    planGold();
    window.addEventListener("hashchange", syncPond);
    window.addEventListener("popstate", syncPond);
    window.addEventListener("pageshow", syncPond);
    document.addEventListener("visibilitychange", syncPond);
    syncPond();
  }

  if (document.body) { start(); } else { document.addEventListener("DOMContentLoaded", start); }
})();