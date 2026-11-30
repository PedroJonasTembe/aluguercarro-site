(function () {
  'use strict';
  var CAT_LABEL = { eventos: 'EVENTOS & CERIMÓNIAS', ligeiros: 'LIGEIROS & SUV', pickups: 'PICK-UPS 4X4', passageiros: 'PASSAGEIROS', carga: 'TRANSPORTE DE CARGA' };
  var STATUS = {
    disponivel: { label: 'DISPONÍVEL', on: true },
    reservado: { label: 'RESERVADO', on: false },
    alugado: { label: 'ALUGADO', on: false },
    manutencao: { label: 'EM MANUTENÇÃO', on: false }
  };
  var settings = { whatsapp: '258840000000' };
  var vehicles = null;
  var state = { cat: 'all', onlyAv: false };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function waLink(text) {
    return 'https://wa.me/' + (settings.whatsapp || '') + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function telOf(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }
  function shortPhone(p) { return String(p || '').replace(/^\+?258\s*/, ''); }

  /* ---------- Menu hambúrguer ---------- */
  var header = document.querySelector('header');
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('mmenu');
  var backdrop = null;
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && !backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'menu-backdrop';
      backdrop.addEventListener('click', function () { setMenu(false); });
      document.body.appendChild(backdrop);
    } else if (!open && backdrop) { backdrop.remove(); backdrop = null; }
    if (typeof setSticky === 'function') setSticky();
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });
  }
  window.addEventListener('scroll', function () { if (header) header.classList.toggle('scrolled', window.scrollY > 8); }, { passive: true });

  /* ---------- Contactos ---------- */
  function applySettings(s) {
    settings = Object.assign(settings, s || {});
    var vals = {
      phone1: settings.phone1, phone2: settings.phone2, email: settings.email,
      instagram: settings.instagram, address: settings.address,
      phone1short: shortPhone(settings.phone1), phone2short: shortPhone(settings.phone2)
    };
    document.querySelectorAll('[data-s]').forEach(function (el) {
      var v = vals[el.getAttribute('data-s')];
      if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-tel]').forEach(function (el) {
      var v = settings[el.getAttribute('data-tel')];
      if (v) el.setAttribute('href', telOf(v));
    });
    document.querySelectorAll('[data-mail]').forEach(function (el) { if (settings.email) el.href = 'mailto:' + settings.email; });
    document.querySelectorAll('[data-ig]').forEach(function (el) { if (settings.instagram) el.href = 'https://instagram.com/' + settings.instagram; });
    if (settings.whatsapp) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
        a.href = a.href.replace(/wa\.me\/\d*/, 'wa.me/' + settings.whatsapp);
      });
    }
  }

  /* ---------- Frota ---------- */
  var grid = document.getElementById('fleet-grid');
  var cats = document.getElementById('fleet-cats');
  var onlyAv = document.getElementById('only-av');

  function card(v, i) {
    var st = STATUS[v.status] || STATUS.disponivel;
    var media = v.img
      ? '<img loading="lazy" src="' + esc(v.img) + '" alt="' + esc(v.name) + '">'
      : '<div class="ph" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#5B6B88"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14l2-5a2 2 0 0 1 2-1.3h10A2 2 0 0 1 19 9l2 5v3H3z"></path><circle cx="7.5" cy="17" r="1.8"></circle><circle cx="16.5" cy="17" r="1.8"></circle></svg><span style="font-size:11px;letter-spacing:.24em;font-weight:600">IMAGEM EM BREVE</span></div>';
    var cta = st.on
      ? '<a class="btn" href="' + esc(waLink('Olá AluguerCarro, gostaria de um orçamento para: ' + v.name)) + '" style="background:#1652C4;color:#fff;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;min-height:44px;display:flex;align-items:center">Peça orçamento</a>'
      : '<a class="btn btn-ghost" href="' + esc(waLink('Olá AluguerCarro, avisem-me quando a viatura ' + v.name + ' estiver disponível.')) + '" style="padding:12px 16px;border-radius:999px;font-size:13px;font-weight:600;min-height:44px;display:flex;align-items:center">Avisar-me</a>';
    var num = String(i + 1).padStart(2, '0');
    return '<article class="card' + (st.on ? '' : ' off') + '" data-cat="' + esc(v.cat) + '" style="background:#fff;border-radius:24px;overflow:hidden;border:1px solid #E6EBF4;display:flex;flex-direction:column">' +
      '<div class="media">' + media +
      '<span style="position:absolute;top:16px;left:16px;background:rgba(11,27,58,.85);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px">Nº ' + num + '</span>' +
      '<span class="st st-' + esc(v.status) + '"><i></i>' + st.label + '</span></div>' +
      '<div style="padding:24px 26px 26px;display:flex;flex-direction:column;gap:14px;flex-grow:1"><div>' +
      '<div style="font-size:11px;letter-spacing:.2em;color:#1652C4;font-weight:600">' + esc(CAT_LABEL[v.cat] || '') + '</div>' +
      '<h3 style="margin:6px 0 0;font-size:22px;font-weight:700;letter-spacing:-.01em">' + esc(v.name) + '</h3>' +
      '<div style="font-size:14px;color:#5B6B88;margin-top:2px">' + esc(v.sub) + '</div></div>' +
      '<p style="margin:0;font-size:14px;line-height:1.6;color:#4A5875">' + esc(v.desc) + '</p>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      '<div style="background:#F4F7FC;border-radius:12px;padding:10px 12px"><div style="font-size:11px;color:#6A7894">' + esc(v.specLabel) + '</div><div style="font-size:13px;font-weight:600">' + esc(v.specValue) + '</div></div>' +
      '<div style="background:#F4F7FC;border-radius:12px;padding:10px 12px"><div style="font-size:11px;color:#6A7894">Ideal para</div><div style="font-size:13px;font-weight:600">' + esc(v.ideal) + '</div></div></div>' +
      '<div style="margin-top:auto;padding-top:14px;border-top:1px solid #EDF0F6;display:flex;justify-content:space-between;align-items:center;gap:12px">' +
      '<div><div style="font-size:11px;color:#6A7894">Preço</div><div style="font-size:16px;font-weight:700">' + esc(v.price || 'Sob consulta') + '</div></div>' + cta +
      '</div></div></article>';
  }

  function renderChips() {
    if (!cats || !vehicles) return;
    var pool = vehicles.filter(function (v) { return !state.onlyAv || (STATUS[v.status] || {}).on; });
    cats.querySelectorAll('.chip').forEach(function (b) {
      var c = b.getAttribute('data-cat');
      var n = c === 'all' ? pool.length : pool.filter(function (v) { return v.cat === c; }).length;
      var span = b.querySelector('span'); if (span) span.textContent = n;
      b.style.display = (c !== 'all' && !vehicles.some(function (v) { return v.cat === c; })) ? 'none' : '';
    });
  }

  function render() {
    if (!grid || !vehicles) return;
    var list = vehicles.filter(function (v) {
      return (state.cat === 'all' || v.cat === state.cat) && (!state.onlyAv || (STATUS[v.status] || {}).on);
    });
    grid.innerHTML = list.length
      ? list.map(function (v) { return card(v, vehicles.indexOf(v)); }).join('')
      : '<div class="fleet-empty">Nenhuma viatura disponível nesta categoria de momento. <a href="' + esc(waLink('Olá AluguerCarro, procuro uma viatura.')) + '">Fale connosco</a> e encontramos uma solução.</div>';
    renderChips();
    if (carousels.fleet) carousels.fleet.refresh();
  }

  function applyStatic() {
    // Antes de os dados chegarem, o filtro funciona sobre os cartões já presentes no HTML.
    grid.querySelectorAll('article[data-cat]').forEach(function (a) {
      a.style.display = (state.cat === 'all' || a.getAttribute('data-cat') === state.cat) ? '' : 'none';
    });
    if (carousels.fleet) carousels.fleet.refresh();
  }

  if (cats) cats.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    state.cat = b.getAttribute('data-cat');
    cats.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    vehicles ? render() : applyStatic();
  });
  if (onlyAv) onlyAv.addEventListener('change', function () { state.onlyAv = onlyAv.checked; if (vehicles) render(); });


  /* ---------- Carrossel (telemóvel/tablet) ---------- */
  var mq = window.matchMedia('(max-width:900px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ARROW_L = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var ARROW_R = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  function Carousel(el, label) {
    var ctrl = document.createElement('div');
    ctrl.className = 'car-ctrl';
    ctrl.innerHTML = '<div class="car-hint">DESLIZE PARA VER MAIS ' + ARROW_R + '</div>' +
      '<div class="car-row"><button type="button" class="car-btn" data-d="-1" aria-label="Anterior">' + ARROW_L + '</button>' +
      '<div class="car-bar" aria-hidden="true"><i></i></div><span class="car-count" aria-live="polite"></span>' +
      '<button type="button" class="car-btn" data-d="1" aria-label="Seguinte">' + ARROW_R + '</button></div>';
    el.parentNode.insertBefore(ctrl, el.nextSibling);
    el.setAttribute('aria-roledescription', 'carrossel');
    el.setAttribute('aria-label', label);
    var hint = ctrl.querySelector('.car-hint'), bar = ctrl.querySelector('.car-bar i'), count = ctrl.querySelector('.car-count');
    var prev = ctrl.querySelector('[data-d="-1"]'), next = ctrl.querySelector('[data-d="1"]');
    var idx = 0, ticking = false, lastTouch = 0, inView = false, timer = null;
    function items() { return Array.prototype.filter.call(el.children, function (c) { return c.offsetParent !== null && !c.classList.contains('fleet-empty'); }); }
    function update() {
      ticking = false;
      var list = items(), n = list.length; if (!n) { ctrl.style.visibility = 'hidden'; return; }
      ctrl.style.visibility = '';
      var mid = el.scrollLeft + el.clientWidth / 2, best = 0, bd = Infinity;
      list.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      idx = best;
      list.forEach(function (c, i) { c.classList.toggle('is-active', i === idx); });
      bar.style.width = ((idx + 1) / n * 100) + '%';
      count.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      prev.disabled = idx === 0; next.disabled = idx === n - 1;
    }
    function go(i, smooth) {
      var list = items(); if (!list.length) return;
      i = (i + list.length) % list.length;
      var c = list[i];
      el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: smooth === false || reduce ? 'auto' : 'smooth' });
    }
    function userAct() { lastTouch = Date.now(); hint.classList.add('gone'); }
    el.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) { el.addEventListener(ev, userAct, { passive: true }); });
    ctrl.addEventListener('click', function (e) { var b = e.target.closest('.car-btn'); if (!b) return; userAct(); go(idx + Number(b.dataset.d)); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: .5 }).observe(el);
    function tick() {
      if (reduce || !mq.matches || !inView || document.hidden || Date.now() - lastTouch < 9000) return;
      go(idx + 1);
    }
    function start() { clearInterval(timer); timer = setInterval(tick, 4200); }
    start();
    el.classList.add('ready');
    mq.addEventListener ? mq.addEventListener('change', update) : mq.addListener(update);
    window.addEventListener('resize', update);
    setTimeout(update, 50);
    return { refresh: function () { el.scrollLeft = 0; setTimeout(update, 30); } };
  }
  var carousels = {};
  var svcGrid = document.getElementById('services-grid');
  if (svcGrid) carousels.svc = Carousel(svcGrid, 'Serviços');
  var fleetGridEl = document.getElementById('fleet-grid');
  if (fleetGridEl) carousels.fleet = Carousel(fleetGridEl, 'Frota');

  /* ---------- Botão fixo em baixo ---------- */
  var sticky = document.querySelector('.sticky-cta');
  var heroEl = document.getElementById('topo'), footEl = document.getElementById('contacto');
  var heroOut = false, footIn = false, fleetIn = false;
  function setSticky() {
    if (!sticky) return;
    var on = heroOut && !footIn && !fleetIn && !(burger && burger.getAttribute('aria-expanded') === 'true');
    sticky.classList.toggle('show', on);
    sticky.setAttribute('aria-hidden', on ? 'false' : 'true');
    sticky.tabIndex = on ? 0 : -1;
  }
  if (sticky && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { heroOut = !es[0].isIntersecting; setSticky(); }, { threshold: 0, rootMargin: '-120px 0px 0px 0px' }).observe(heroEl);
    new IntersectionObserver(function (es) { footIn = es[0].isIntersecting; setSticky(); }).observe(footEl);
    new IntersectionObserver(function (es) { fleetIn = es[0].isIntersecting; setSticky(); }, { rootMargin: '-35% 0px -35% 0px' }).observe(document.getElementById('fleet-grid'));
    if (burger) burger.addEventListener('click', function () { setTimeout(setSticky, 0); });
  }

  fetch('/api/fleet', { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      applySettings(data.settings);
      vehicles = (data.vehicles || []).filter(function (v) { return v.visible !== false; });
      document.querySelectorAll('[data-count="total"]').forEach(function (el) { el.textContent = vehicles.length; });
      render();
    })
    .catch(function () { /* Sem API (ex.: ficheiro aberto localmente): fica a versão estática. */ });
})();
