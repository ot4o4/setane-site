/* Textures africaines des affiches SETANE (portage de Texture.java : kente, bogolan, wax,
 * ndebele/andes, adinkra). Motif net, sans flou, posé sur le dégradé de la couleur de la chaîne. */
'use strict';

const Texture = (() => {
  const FIELDS = ['#2F7D32', '#5B3A6E', '#8E2B2B', '#1F5E8C', '#7A4A1C', '#0F6B5C', '#6B2E50',
    '#3C5A1E', '#8A5A12', '#24476B', '#702A1E', '#2E5E4E', '#5C2E7A', '#7E3B12'];

  function seed(s) { let h = 17; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h & 0x7fffffff; }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade([r, g, b], k) {         // k > 0 éclaircit, k < 0 assombrit (même logique que Ui.shade)
    const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
    return [f(r), f(g), f(b)];
  }
  const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

  function kente(c, w, h, p, sd) {
    const band = 26, blk = 22;
    for (let i = 0; i * band < h + band; i++) {
      const y = i * band, col = p[(i + sd % 3) % 3];
      c.fillStyle = rgba(shade(col, -0.45), 0.55); c.fillRect(0, y, w, band);
      for (let j = 0; j * blk < w + blk; j++) {
        const x = j * blk - (i % 2) * blk / 2;
        if ((i + j) % 2 === 0) {
          c.strokeStyle = rgba(p[(i + j + 1) % 3], 0.55); c.lineWidth = 1.6; c.beginPath();
          for (let t = x + 3; t < x + blk - 2; t += 4) { c.moveTo(t, y + 3); c.lineTo(t, y + band - 3); }
          c.stroke();
        } else {
          const cx = x + blk / 2, cy = y + band / 2;
          c.fillStyle = rgba(p[(i + j + 2) % 3], 0.6); c.beginPath();
          c.moveTo(cx, cy - 7); c.lineTo(cx + 6, cy); c.lineTo(cx, cy + 7); c.lineTo(cx - 6, cy); c.closePath(); c.fill();
        }
      }
      c.strokeStyle = rgba(p[(i + 1) % 3], 0.7); c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, y + 1); c.lineTo(w, y + 1); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y + band - 1); c.lineTo(w, y + band - 1); c.stroke();
    }
  }

  function bogolan(c, w, h, p) {
    const row = 22;
    for (let i = 0; i * row < h + row; i++) {
      const y = i * row + row / 2, col = rgba(p[(i + 1) % 3], 0.55);
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.6;
      if (i % 3 === 0) {
        c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x < w + 10; x += 10) c.lineTo(x + 5, y + ((x / 10) % 2 === 0 ? -5 : 5));
        c.stroke();
      } else if (i % 3 === 1) {
        for (let x = 6; x < w; x += 9) { c.beginPath(); c.arc(x, y, 1.7, 0, 7); c.fill(); }
      } else {
        c.lineWidth = 1.5; c.beginPath();
        for (let x = 8; x < w; x += 16) { c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4); }
        c.stroke();
      }
      c.strokeStyle = rgba(p[i % 3], 0.25); c.lineWidth = 1; c.beginPath(); c.moveTo(0, i * row); c.lineTo(w, i * row); c.stroke();
    }
  }

  function wax(c, w, h, p) {
    const s = 36;
    for (let iy = 0; iy * s < h + s; iy++) for (let ix = -1; ix * s < w + s; ix++) {
      const cx = ix * s + (iy % 2) * s / 2, cy = iy * s;
      c.fillStyle = rgba(p[0], 0.3); c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.fill();
      c.strokeStyle = rgba(p[1], 0.45); c.lineWidth = 1.4; c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.stroke();
      c.strokeStyle = rgba(p[2], 0.55); c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, 8.5, 0, 7); c.stroke();
      c.fillStyle = rgba(p[1], 0.6); c.beginPath(); c.arc(cx, cy, 3.5, 0, 7); c.fill();
      c.fillStyle = rgba(p[2], 0.55); c.beginPath(); c.arc(cx + s / 2, cy + s / 2, 1.8, 0, 7); c.fill();
    }
  }

  function andes(c, w, h, p) {          // Ndebele : losanges en escalier (pavés carrés)
    const u = 3, tile = 12, cols = Math.ceil(w / u) + 2, rows = Math.ceil(h / u) + 2;
    const fm = (a, b) => ((a % b) + b) % b;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const ty = Math.floor(y / tile), shift = (ty % 2) * tile / 2;
      const d = Math.abs(fm(x + shift, tile) - tile / 2) + Math.abs(fm(y, tile) - tile / 2);
      let col = -1;
      if (d === 6 || d === 5) col = 0; else if (d === 3) col = 1; else if (d === 0) col = 2;
      if (col < 0) continue;
      c.fillStyle = rgba(p[col], col === 0 ? 0.4 : 0.55); c.fillRect(x * u, y * u, u - 0.4, u - 0.4);
    }
  }

  function adinkra(c, w, h, p) {
    const s = 40;
    for (let iy = 0; iy * s < h + s; iy++) for (let ix = 0; ix * s < w + s; ix++) {
      const cx = ix * s + s / 2, cy = iy * s + s / 2;
      if ((ix + iy) % 2 === 0) {
        c.strokeStyle = rgba(p[1], 0.5); c.lineWidth = 1.6; c.beginPath();
        for (let k = 0; k <= 60; k++) {
          const t = k / 60 * Math.PI * 4.2, rr = 1.5 + t * 0.95;
          const x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr;
          k ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
      } else {
        c.fillStyle = rgba(p[2], 0.55); c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
        c.strokeStyle = rgba(p[2], 0.45); c.lineWidth = 1.5; c.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = Math.PI * k / 4;
          c.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); c.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
        }
        c.stroke();
      }
      c.strokeStyle = rgba(p[0], 0.35); c.lineWidth = 1; c.strokeRect(ix * s + 2, iy * s + 2, s - 4, s - 4);
    }
  }

  function weave(c, w, h) {
    c.lineWidth = 0.5;
    for (let y = 0, i = 0; y < h; y += 1.6, i++) {
      c.strokeStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.045)';
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    for (let x = 0, i = 0; x < w; x += 1.6, i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.045)';
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    }
  }

  /** Peint l'affiche d'une chaîne dans le canvas (taille CSS w×h). */
  function paint(canvas, name) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 430;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);
    const sd = seed(name || '');
    const field = hex(FIELDS[sd % FIELDS.length]);

    // 1. dégradé d'origine
    const g = c.createLinearGradient(0, 0, w * 0.35, h);
    g.addColorStop(0, rgba(shade(field, 0.18), 1)); g.addColorStop(0.46, rgba(field, 1)); g.addColorStop(1, rgba(shade(field, -0.66), 1));
    c.fillStyle = g; c.fillRect(0, 0, w, h);

    // 2. motif africain : clair de la couleur de la chaîne, crème et or (net, sans flou)
    const pal = [shade(field, 0.55), [237, 227, 204], [245, 200, 76]];
    c.save(); c.globalAlpha = 165 / 255;
    [kente, bogolan, wax, andes, adinkra][sd % 5](c, w, h, pal, sd);
    c.restore();
    weave(c, w, h);

    // 3. halo et voile : logo et nom lisibles
    const gl = c.createRadialGradient(w * 0.5, h * 0.28, 0, w * 0.5, h * 0.28, w * 0.8);
    gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(0.55, 'rgba(255,255,255,.04)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(0, 0, w, h);
    const v = c.createLinearGradient(0, h * 0.45, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }

  return { paint };
})();
