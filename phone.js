(() => {
  'use strict';
  const mounted = new WeakMap();
  const tabs = ['Accueil', 'Catalogue', 'Chaînes'];
  const programmes = ['Sénégal', 'Sony Ciné', 'Sport', 'Trace', 'Pluto TV', 'Divertissement'];
  const channels = ['RTS 1', 'SEN TV', 'Walf TV', '7TV', 'CANAL+', 'beIN SPORTS', 'TF1', 'France 24'];
  const marks = ['RTS 1', 'SEN', 'Walf', '7TV', 'C+', 'beIN', 'TF1', '24'];
  const icons = {
    home: '<path d="M3 9.5 12 2l9 7.5V21h-6v-7H9v7H3z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
    tv: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M8 22h8M9 2l3 3 3-3"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="M10 8.7V15.3L15.3 12z" fill="currentColor" stroke-width="1.2"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
  const status = `<div class="stp-status" aria-hidden="true">
    <span>9:41</span><i></i>
    <svg viewBox="0 0 69 14" fill="currentColor">
      <rect x="0" y="8" width="3.4" height="5" rx=".8"/><rect x="5" y="6" width="3.4" height="7" rx=".8"/><rect x="10" y="3.5" width="3.4" height="9.5" rx=".8"/><rect x="15" y="1" width="3.4" height="12" rx=".8"/>
      <path d="M22 4Q30-3 38 4L36.2 6Q30 .8 23.8 6ZM25.1 7.3Q30 3.1 34.9 7.3L33 9.2Q30 6.8 27 9.2ZM28.1 10.4Q30 8.7 31.9 10.4L30 13Z"/>
      <rect x="43" y="1.3" width="22" height="11.4" rx="3.2" stroke="currentColor" stroke-opacity=".8" fill="none"/><rect x="44.6" y="2.9" width="18.8" height="8.2" rx="2"/><path d="M66.5 5Q70 7 66.5 9Z"/>
    </svg></div>`;
  const screenHeader = title => `<div class="stp-brand"><img src="assets/logo.svg" alt="Setane">${svg('search')}</div><div class="stp-heading">${title}</div>`;
  const posters = programmes.map((title, i) => `<div class="stp-card"><div class="art art-${i}"></div><span>${title}</span></div>`).join('');
  const tv = channels.map((name, i) => `<div class="stp-tv"><span class="stp-mark stp-m${i}">${marks[i]}</span><span class="stp-station">${name}</span>${svg('play')}</div>`).join('');
  const dock = tabs.map((tab, i) => `<button type="button" class="stp-tab" data-stp-tab="${i}" aria-label="Afficher ${tab} dans le téléphone" aria-pressed="${i === 0}">${svg(['home','grid','tv'][i])}<span>${tab}</span></button>`).join('');
  const thickness = Array.from({length: 15}, (_,i) => `<i class="stp-slice" style="transform:translateZ(${(i - 7) * .56}em)"></i>`).join('');
  const lens = Array.from({length: 3}, (_,i) => `<i class="stp-lens stp-lens-${i}"></i>`).join('');
  const device = `<div class="stp-stage"><div class="stp-box">
    <div class="stp-float"><div class="stp-rotor">
      <div aria-hidden="true" class="stp-frame">${thickness}
        <div class="stp-edge stp-left"><i></i><i></i><i></i></div><div class="stp-edge stp-right"><i></i></div>
        <div class="stp-edge stp-top"></div><div class="stp-edge stp-bottom"><i></i></div>
        <div class="stp-back"><div class="stp-backplate"><img src="assets/logo.svg" alt=""></div><div class="stp-camera">${lens}<i class="stp-flash"></i><i class="stp-focus"></i></div></div>
      </div>
      <div class="stp-front">
        <div class="stp-panel">
          <div class="stp-scenes">
            <div class="stp-scene stp-poster" aria-hidden="false"><img src="assets/affiche-setane.jpg" alt="Affiche Setane, votre écran, vos chaînes" draggable="false" loading="lazy"></div>
            <div class="stp-scene stp-catalog" aria-hidden="true">${screenHeader('À l’affiche')}<div class="stp-grid">${posters}</div></div>
            <div class="stp-scene stp-channels" aria-hidden="true">${screenHeader('Chaînes TV')}<div class="stp-rows">${tv}</div></div>
          </div>
          ${status}<div class="stp-dock">${dock}</div><div class="stp-homebar"></div>
        </div>
      </div>
    </div></div>
  </div></div>`;

  window.createSetanePhone = function createSetanePhone(host) {
    mounted.get(host)?.destroy();
    const fragment = document.createElement('template');
    fragment.innerHTML = device;
    const stage = fragment.content.firstElementChild;
    host.replaceChildren(stage);
    const box = stage.querySelector('.stp-box');
    const rotor = stage.querySelector('.stp-rotor');
    const panels = Array.from(stage.querySelectorAll('.stp-scene'));
    const buttons = Array.from(stage.querySelectorAll('.stp-tab'));
    const front = stage.querySelector('.stp-front');
    const signal = new AbortController();
    const listen = (target, name, callback, options = {}) => target.addEventListener(name, callback, { ...options, signal: signal.signal });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    box.tabIndex = 0;
    box.setAttribute('role','group');
    box.setAttribute('aria-label','Téléphone Setane en 3D. Faites glisser ou utilisez les flèches pour le tourner. Appuyez sur Entrée pour le remettre de face.');
    const fit = () => {
      const width = Math.min(stage.clientWidth * .84, stage.clientHeight * .945 * 9 / 19);
      host.style.setProperty('--wide-scale',Math.min(1.04,stage.clientWidth*.94/(width*19/9)) || 1);
      if (width > 0) box.style.fontSize = width / 100 + 'px';
    };
    const resize = new ResizeObserver(fit);
    resize.observe(stage);
    fit();
    let x = 0, y = 0, pointer = null, lastDrag = -Infinity;
    let mode = 0;
    const clamp = (v,lo,hi) => Math.min(hi, Math.max(lo,v));
    function render() {
      rotor.style.transform = `rotateX(${x}deg) rotateY(${y}deg) rotateZ(0deg)`;
      const radians = y * Math.PI / 180;
      front.style.setProperty('--stp-shine', (35 + Math.sin(radians) * 58) + '%');
      const back = Math.cos(radians) < 0;
      buttons.forEach(button => { button.tabIndex = back ? -1 : 0; });
      front.style.pointerEvents = back ? 'none' : '';
    }
    function cancelGesture() {
      const id = pointer?.id;
      pointer = null;
      box.classList.remove('stp-moving');
      if (id !== undefined && box.hasPointerCapture(id)) box.releasePointerCapture(id);
    }
    function reset() {
      cancelGesture();
      y = Math.round(y / 360) * 360;
      x = 0;
      render();
    }
    function setMode(index) {
      if (!Number.isInteger(index) || index < 0 || index >= panels.length) return;
      mode = index;
      panels.forEach((panel, i) => panel.setAttribute('aria-hidden', String(i !== index)));
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      if (Math.cos(y * Math.PI / 180) < .5 || Math.abs(x) > 18) reset();
    }
    function activate(index) {
      setMode(index);
      host.dispatchEvent(new CustomEvent('setanephonechange', {bubbles:true, detail:{ index:mode }}));
    }
    buttons.forEach((button, i) => listen(button, 'click', event => {
      if (event.detail && performance.now() - lastDrag < 300) return;
      activate(i);
    }));
    listen(box, 'keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.target !== box) return;
      const dx = event.shiftKey ? 45 : 15;
      if (event.key === 'Enter' && event.target !== box) return;
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Home'].includes(event.key)) return;
      event.preventDefault();
      cancelGesture();
      if (event.key === 'Enter' || event.key === 'Home') { reset(); return; }
      if (event.key === 'ArrowLeft') y -= dx;
      if (event.key === 'ArrowRight') y += dx;
      if (event.key === 'ArrowUp') x = clamp(x + 6,-28,28);
      if (event.key === 'ArrowDown') x = clamp(x - 6,-28,28);
      if (Math.cos(y * Math.PI / 180) < 0 && event.target !== box) box.focus({preventScroll:true});
      render();
    });
    listen(box, 'pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || pointer || event.target.closest('.showcase') || host.closest('.wide')) return;
      pointer = { id:event.pointerId, u:event.clientX, v:event.clientY, x, y, at:event.timeStamp, last:event.clientX, velocity:0, moved:false };
      if (!event.target.closest('.stp-tab')) box.setPointerCapture(event.pointerId);
    });
    listen(box, 'pointermove', event => {
      if (event.pointerId !== pointer?.id) return;
      const dx = event.clientX - pointer.u;
      const dy = event.clientY - pointer.v;
      if (!pointer.moved && Math.hypot(dx,dy) < 5) return;
      if (!pointer.moved) {
        box.setPointerCapture(pointer.id);
        pointer.moved = true;
        box.classList.add('stp-moving');
      }
      const scale = 165 / Math.max(120, box.offsetWidth);
      const dt = Math.max(8, event.timeStamp - pointer.at);
      pointer.velocity = .5 * pointer.velocity + .5 * scale * (event.clientX - pointer.last) / dt;
      pointer.last = event.clientX;
      pointer.at = event.timeStamp;
      y = pointer.y + dx * scale;
      x = clamp(pointer.x - dy * scale * .45, -28, 28);
      render();
    });
    function release(event) {
      if (event.pointerId !== pointer?.id) return;
      if (event.type === 'lostpointercapture' && event.target !== box) return;
      const gesture = pointer;
      cancelGesture();
      if (!gesture.moved) return;
      lastDrag = performance.now();
      if (!reduced.matches && event.type === 'pointerup' && event.timeStamp - gesture.at < 85) y += clamp(gesture.velocity * 68, -62, 62);
      x = clamp(x, -16, 16);
      render();
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(type => listen(box, type, release));
    listen(box, 'dblclick', event => { if (!event.target.closest('.stp-tab')) reset(); });
    listen(box, 'dragstart', event => event.preventDefault());
    render();
    const api = { setMode, reset, destroy() {
      signal.abort();
      cancelGesture();
      resize.disconnect();
      stage.remove();
      if (mounted.get(host) === api) mounted.delete(host);
    }};
    mounted.set(host, api);
    return api;
  };
})();
