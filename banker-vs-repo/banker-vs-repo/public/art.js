// Pixel art: breadstick avatars, trucks and the two night cityscapes.
(function () {
  const D = window.GAMEDATA;
  const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;

  // ---- 20 tops on a 16 x 34 grid. Face block is x 4..11, y 10..16 ----
  const W = '#f4f4f4';
  const TOP_ART = [
    [[6, 10, 2, 1, 'rgba(255,255,255,.4)']],                                                     // Bald
    [[3, 9, 10, 2, W], [4, 6, 8, 3, '#d7263d'], [5, 4, 6, 2, '#d7263d'], [7, 2, 4, 2, '#d7263d'], [10, 1, 2, 2, '#d7263d'], [11, 0, 3, 3, W]], // Santa
    [[4, 7, 8, 3, '#2b6cff'], [5, 6, 6, 1, '#2b6cff'], [11, 9, 4, 1, '#1b46b0'], [7, 7, 1, 1, '#fff']],           // Cap
    [[2, 3, 12, 7, '#3b2416'], [3, 2, 10, 1, '#3b2416'], [1, 5, 1, 6, '#3b2416'], [14, 5, 1, 6, '#3b2416'], [2, 10, 2, 4, '#3b2416'], [12, 10, 2, 4, '#3b2416']], // Afro
    [[3, 9, 10, 1, '#c0392b'], [4, 6, 8, 3, '#1f9e4a'], [6, 4, 5, 2, '#1f9e4a'], [9, 2, 3, 2, '#1f9e4a'], [12, 1, 2, 2, '#1f9e4a'], [13, 2, 2, 2, '#ffd23f']], // Elf
    [[4, 4, 1, 6, '#8b5a2b'], [2, 5, 2, 1, '#8b5a2b'], [2, 3, 1, 2, '#8b5a2b'], [5, 3, 1, 2, '#8b5a2b'], [11, 4, 1, 6, '#8b5a2b'], [12, 5, 2, 1, '#8b5a2b'], [13, 3, 1, 2, '#8b5a2b'], [10, 3, 1, 2, '#8b5a2b']], // Antlers
    [[2, 9, 12, 1, '#141414'], [4, 2, 8, 7, '#141414'], [4, 7, 8, 1, '#c0392b']],                   // Top hat
    [[4, 7, 8, 3, '#e74c3c'], [5, 6, 6, 1, '#e74c3c'], [4, 9, 8, 1, W], [7, 4, 2, 2, W]],             // Toque
    [[1, 9, 14, 1, '#b07a3a'], [2, 8, 2, 1, '#b07a3a'], [12, 8, 2, 1, '#b07a3a'], [5, 4, 6, 5, '#b07a3a'], [5, 7, 6, 1, '#5a3a1a'], [7, 4, 2, 1, '#8a5a26']], // Cowboy
    [[4, 8, 8, 2, '#ffcc33'], [4, 6, 2, 2, '#ffcc33'], [7, 5, 2, 3, '#ffcc33'], [10, 6, 2, 2, '#ffcc33'], [5, 4, 1, 2, '#ffcc33'], [8, 3, 1, 2, '#ffcc33'], [11, 4, 1, 2, '#ffcc33']], // Spiky
    [[4, 8, 8, 2, '#6b3e1f'], [4, 10, 1, 2, '#6b3e1f'], [12, 9, 2, 2, '#6b3e1f'], [13, 11, 2, 6, '#6b3e1f'], [12, 16, 2, 2, '#6b3e1f']], // Ponytail
    [[7, 2, 2, 8, '#ff3fa4'], [6, 4, 1, 1, '#ff3fa4'], [9, 4, 1, 1, '#ff3fa4']],                    // Mohawk
    [[4, 7, 8, 3, '#2e1a10'], [3, 8, 1, 3, '#2e1a10'], [12, 8, 1, 3, '#2e1a10'], [4, 6, 2, 1, '#2e1a10'], [7, 6, 2, 1, '#2e1a10'], [10, 6, 2, 1, '#2e1a10']], // Curly
    [[4, 8, 8, 2, '#1a1a1a'], [6, 5, 4, 3, '#1a1a1a'], [5, 6, 1, 1, '#1a1a1a'], [10, 6, 1, 1, '#1a1a1a']], // Bun
    [[4, 7, 8, 3, '#ffd23f'], [4, 5, 1, 2, '#ffd23f'], [7, 4, 2, 3, '#ffd23f'], [11, 5, 1, 2, '#ffd23f'], [6, 8, 1, 1, '#e74c3c'], [9, 8, 1, 1, '#2b6cff']], // Crown
    [[4, 9, 8, 1, '#1e8449'], [3, 10, 10, 1, 'rgba(46,204,113,.9)']],                               // Green visor
    [[4, 6, 8, 4, '#ffcc00'], [5, 5, 6, 1, '#ffcc00'], [3, 9, 10, 1, '#e6a800'], [7, 5, 2, 4, '#ffe066']], // Hard hat
    [[3, 2, 10, 4, '#fafafa'], [4, 1, 3, 1, '#fafafa'], [9, 1, 3, 1, '#fafafa'], [5, 6, 6, 4, '#fafafa'], [5, 9, 6, 1, '#d6d6d6']], // Chef
    [[4, 6, 8, 4, '#f4f8ff'], [5, 5, 6, 1, '#f4f8ff'], [6, 7, 1, 1, '#111'], [9, 7, 1, 1, '#111'], [7, 3, 2, 2, '#ff8c1a'], [8, 2, 1, 1, '#ff8c1a']], // Snowman
    [[4, 6, 8, 4, '#9aa3ad'], [5, 5, 6, 1, '#9aa3ad'], [4, 9, 8, 1, '#6b7380'], [2, 4, 2, 3, '#f2e6c9'], [1, 2, 1, 2, '#f2e6c9'], [12, 4, 2, 3, '#f2e6c9'], [14, 2, 1, 2, '#f2e6c9']] // Viking
  ];

  function block(x, y, w, h, c) {
    return R(x, y, w, h, c) + R(x + w - 1, y, 1, h, 'rgba(0,0,0,.28)') + R(x, y, w - 1, 1, 'rgba(255,255,255,.22)');
  }

  function avatar(av, size, extra) {
    av = av || { face: 0, body: 0, bottom: 0, top: 0 };
    const h = size || 64, w = Math.round(h * 16 / 34);
    let s = R(3, 33, 10, 1, 'rgba(0,0,0,.35)');
    s += block(4, 10, 8, 7, D.FACE[av.face] || D.FACE[0]);
    s += block(4, 17, 8, 8, D.CLOTH[av.body] || D.CLOTH[0]);
    s += block(4, 25, 8, 8, D.CLOTH[av.bottom] || D.CLOTH[0]);
    s += R(7, 30, 2, 3, 'rgba(0,0,0,.35)');
    for (const r of TOP_ART[av.top] || []) s += R(...r);
    return `<svg class="av ${extra || ''}" viewBox="0 0 16 34" width="${w}" height="${h}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }

  // ---- trucks on a 32 x 16 grid ----
  // The Repo's truck: a brown box delivery truck that hauls your stuff away (generic, no logo).
  function tow(h) {
    const s = [
      R(1, 2, 20, 10, '#6b4423'), R(1, 2, 20, 1, '#8a5a30'), R(1, 2, 1, 10, '#8a5a30'),
      R(1, 8, 20, 1, '#d7263d'),                                   // Repo-red stripe
      R(4, 4, 6, 3, '#4a2e17'), R(12, 4, 6, 3, '#4a2e17'),           // panel insets
      R(20, 2, 1, 10, '#3e2614'),
      R(21, 5, 8, 7, '#5a3a1e'), R(21, 5, 8, 1, '#7a5230'), R(24, 6, 4, 3, '#9fd8ff'),
      R(21, 6, 2, 6, '#2b1a0c'),                                   // open side door
      R(29, 9, 2, 3, '#999'), R(29, 7, 1, 2, '#fff3a0'),
      R(0, 11, 2, 1, '#999'),
      R(4, 12, 4, 4, '#111'), R(5, 13, 2, 2, '#888'), R(22, 12, 4, 4, '#111'), R(23, 13, 2, 2, '#888')
    ].join('');
    return `<svg class="truck" viewBox="0 0 32 16" height="${h || 40}" width="${(h || 40) * 2}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }
  function money(h) {
    const s = [
      R(9, 2, 22, 10, '#3d5a40'), R(9, 2, 22, 1, '#5f8763'), R(9, 7, 22, 1, '#ffd23f'),
      R(18, 3, 4, 3, '#ffd23f'), R(19, 4, 2, 1, '#3d5a40'),
      R(2, 5, 7, 7, '#2f4732'), R(3, 6, 4, 3, '#9fd8ff'), R(1, 9, 1, 2, '#fff3a0'), R(1, 11, 3, 1, '#999'),
      R(5, 12, 4, 4, '#111'), R(6, 13, 2, 2, '#888'), R(23, 12, 4, 4, '#111'), R(24, 13, 2, 2, '#888')
    ].join('');
    return `<svg class="truck" viewBox="0 0 32 16" height="${h || 40}" width="${(h || 40) * 2}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }

  // ---- cityscapes on a 300 x 270 stage, drawn wider so big screens stay filled ----
  function rng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function tower(out, r, x, top, w, base, col, lit) {
    out.push(R(x, top, w, base - top, col));
    out.push(R(x, top, 1, base - top, 'rgba(255,255,255,.06)'));
    for (let y = top + 3; y < base - 3; y += 5)
      for (let wx = x + 2; wx < x + w - 2; wx += 4)
        out.push(`<rect class="w${r() < (lit || 0.3) ? ' on' : ''}" x="${wx}" y="${y}" width="2" height="2"/>`);
  }
  function common(out, r, seed) {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(r() * 900) - 300, y = Math.floor(r() * 150) - 40;
      out.push(`<rect class="star" style="animation-delay:${(r() * 4).toFixed(1)}s" x="${x}" y="${y}" width="${r() < .2 ? 2 : 1}" height="${r() < .2 ? 2 : 1}"/>`);
    }
    out.push(`<circle cx="250" cy="38" r="12" fill="#fff3c4"/><circle cx="246" cy="35" r="2" fill="#efe0a8"/><circle cx="254" cy="42" r="3" fill="#efe0a8"/>`);
    for (let x = -620; x < 920; x += 10 + Math.floor(r() * 14)) {        // far skyline
      const h = 25 + Math.floor(r() * 55);
      out.push(R(x, 215 - h, 12 + Math.floor(r() * 10), h + 20, '#12143a'));
    }
    for (let x = -620; x < 920; x += 16 + Math.floor(r() * 10)) {        // near filler beyond the stage
      if (x > -10 && x < 310) continue;
      const w = 14 + Math.floor(r() * 10);
      tower(out, r, x, 215 - (40 + Math.floor(r() * 70)), w, 232, '#1b1e46', 0.22);
    }
  }
  function river(out, r) {
    out.push(R(-700, 232, 1700, 60, '#0b1134'));
    for (let i = 0; i < 70; i++) out.push(R(Math.floor(r() * 1500) - 600, 236 + Math.floor(r() * 30), 3 + Math.floor(r() * 8), 1, 'rgba(255,215,122,.35)'));
  }

  function edmonton() {
    const r = rng(780), o = [];
    common(o, r);
    // Downtown core
    [[112, 150, 16], [130, 120, 18], [150, 140, 14], [166, 98, 16], [214, 112, 18], [234, 135, 16], [252, 150, 18]].forEach(([x, t, w]) => tower(o, r, x, t, w, 214, '#1e2150'));
    // Stantec Tower: tallest, slanted top
    tower(o, r, 186, 56, 16, 214, '#262a5e', 0.4);
    o.push(`<polygon points="186,56 202,44 202,56" fill="#262a5e"/>`, R(201, 40, 1, 6, '#ff5a5a'));
    // Legislature with stepped dome
    o.push(R(26, 186, 64, 28, '#23285a'), R(26, 186, 64, 2, '#3a4180'));
    for (let x = 30; x < 88; x += 6) o.push(R(x, 192, 2, 20, '#ffd77a55'));
    o.push(R(48, 174, 20, 12, '#2a3068'), R(46, 168, 24, 6, '#3a4180'), R(49, 163, 18, 5, '#3a4180'), R(52, 159, 12, 4, '#3a4180'), R(56, 155, 4, 4, '#3a4180'), R(57, 150, 2, 5, '#ffd77a'));
    // Muttart pyramids in the valley
    [[96, 18], [112, 24], [130, 16], [144, 20]].forEach(([x, h], i) => {
      o.push(`<polygon points="${x},232 ${x + h},${232 - h} ${x + 2 * h},232" fill="${i % 2 ? '#4766c9' : '#5a7be0'}"/>`);
      o.push(`<polygon points="${x + h},${232 - h} ${x + 2 * h},232 ${x + h + 3},232" fill="rgba(0,0,0,.25)"/>`);
    });
    river(o, r);
    // High Level Bridge
    o.push(R(-700, 214, 1700, 2, '#3a4180'), R(-700, 224, 1700, 4, '#2c3170'));
    for (let x = -700; x < 1000; x += 8) o.push(R(x, 214, 1, 10, '#3a4180'));
    for (let x = -680; x < 1000; x += 48) o.push(R(x, 228, 5, 40, '#232860'));
    for (let x = -700; x < 1000; x += 6) o.push(`<rect class="lamp" x="${x}" y="223" width="1" height="1"/>`);
    return o.join('');
  }

  function montreal() {
    const r = rng(1642), o = [];
    common(o, r);
    // Mount Royal and its lit cross
    o.push(`<polygon points="-80,232 -30,196 0,170 30,150 52,144 78,152 104,174 140,214 150,232" fill="#10282c"/>`);
    o.push(R(48, 116, 22, 22, 'rgba(255,248,208,.08)'), R(57, 112, 3, 32, '#fff8d0'), R(51, 120, 15, 3, '#fff8d0'));
    // Downtown
    [[112, 150, 14], [128, 128, 16], [178, 112, 18], [198, 140, 14]].forEach(([x, t, w]) => tower(o, r, x, t, w, 214, '#1e2150'));
    // Place Ville Marie (cruciform) with beacon
    tower(o, r, 146, 96, 28, 214, '#262a5e', 0.42);
    o.push(R(152, 92, 16, 4, '#262a5e'), R(159, 86, 2, 6, '#9aa3ad'));
    o.push(`<polygon class="beam" points="160,88 60,60 60,70" fill="rgba(255,255,220,.18)"/>`);
    // Biosphère: geodesic dome on Île Sainte-Hélène, drawn as a lit lattice ball
    {
      const cx = 258, cy = 192, rr = 30, base = 216;
      o.push(`<clipPath id="bio"><rect x="${cx - rr}" y="${cy - rr}" width="${rr * 2}" height="${base - (cy - rr)}"/></clipPath>`);
      o.push(`<g clip-path="url(#bio)"><circle cx="${cx}" cy="${cy}" r="${rr}" fill="#1f2a5c"/>`);
      for (let y = cy - rr + 6; y < base; y += 6) {           // rings
        const half = Math.round(Math.sqrt(Math.max(0, rr * rr - (y - cy) * (y - cy))));
        if (half > 1) o.push(R(cx - half, y, half * 2, 1, '#7f9be8'));
      }
      for (let x = cx - rr + 6; x < cx + rr; x += 6) {        // meridians
        const half = Math.round(Math.sqrt(Math.max(0, rr * rr - (x - cx) * (x - cx))));
        if (half > 1) o.push(R(x, cy - half, 1, Math.min(half * 2, base - (cy - half)), '#7f9be8'));
      }
      for (let i = 0; i < 14; i++) {                          // glints where the lattice meets
        const ang = (i / 14) * Math.PI * 2, d = rr * (0.3 + (i % 3) * 0.22);
        const x = Math.round(cx + Math.cos(ang) * d), y = Math.round(cy + Math.sin(ang) * d);
        if (y < base - 2) o.push(R(x, y, 2, 2, '#ffd77a'));
      }
      o.push(`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="#a9bdf2" stroke-width="1.5"/></g>`);
      o.push(R(cx - rr - 4, base, rr * 2 + 8, 3, '#2d3266'));
    }
    river(o, r);
    // Jacques Cartier Bridge with its steel arch
    o.push(R(-700, 224, 1700, 4, '#1f4a3f'));
    for (let i = 0; i <= 24; i++) {
      const x = 120 + i * 6, h = Math.round(Math.sin(Math.PI * i / 24) * 26);
      o.push(R(x, 222 - h, 6, 2, '#2f6b5b'), R(x, 222 - h, 1, h + 2, '#2f6b5b'));
    }
    for (let x = -700; x < 1000; x += 10) o.push(R(x, 220, 1, 4, '#2f6b5b'));
    for (let x = -690; x < 1000; x += 42) o.push(R(x, 228, 5, 40, '#173a31'));
    for (let x = -700; x < 1000; x += 6) o.push(`<rect class="lamp" x="${x}" y="223" width="1" height="1"/>`);
    return o.join('');
  }

  const cache = {};
  function city(which) {
    if (!cache[which]) cache[which] = which === 'mtl' ? montreal() : edmonton();
    return `<svg viewBox="0 0 300 270" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" aria-hidden="true">${cache[which]}</svg>`;
  }

  window.ART = { avatar, tow, money, city };
})();
