(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const racine = document.documentElement, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mq = matchMedia('(max-width:860px)'), etroit = () => mq.matches;
  const mp = matchMedia('(max-width:860px) and (orientation:portrait)'), debout = () => mp.matches; // telephone tenu droit
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- 1. Le sucre et le voyage dans la boite ---------- */
  // centre de chaque gateau dans la photo, zoom ordinateur, zoom telephone
  const ARRETS = [[.165, .235, 2.05, 2.5], [.455, .237, 2, 2.6], [.405, .4, 2.1, 1.85], [.685, .692, 2, 2.1], [.137, .672, 2.1, 2.1], [.645, .8, 1.75, 2.1, 1]]; // dernier 1 : ardoise en haut
  function recit() {
    const photo = $('#photo-boite'), toile = $('#sucre'), scene = $('.scene');
    let S;
    try { S = Sucre(toile, photo); } catch (e) { S = null; } // file:// ou carte graphique refusee : la photo fixe reste
    if (!S) return;
    racine.classList.add('anime');
    const v = { cx: 0, cy: 0, zoom: 1, vent: 0, voile: 0, dx: 0, dy: 0, x0: 0, y0: 0, x1: 1, y1: 1 };
    let L = 0, H = 0, ecriture = null;
    const mesurer = () => {
      L = scene.clientWidth; H = scene.clientHeight;
      const t = debout(), tete = $('.tete').offsetHeight;
      Object.assign(v, { depart: { cx: .5, cy: t ? .40 : .42, zoom: t ? 1.06 : 1.22, x0: t ? 0 : .4, y0: tete / H, x1: 1, y1: t ? $('.ouverture').offsetTop / H : 1 } });
      S.taille(L, H, Math.min(devicePixelRatio || 1, t ? 2 : 1.75));
      const libre = t ? $('.ouverture').offsetTop - tete : $('.ouverture').offsetTop + $('.ouverture h1').offsetTop - tete;
      const couche = !t && libre < 200; // telephone couche : pas de place au-dessus du titre, le mot va sur la photo
      const corps = t ? Math.min(L * .55, libre * .76) : couche ? Math.min(L * .3, (H - tete) * .5) : Math.min(L * .27, H * .47, libre * .93);
      S.mot({ texte: 'سكّر', police: 'Rakkas', x: L * (t ? .5 : couche ? .7 : .43), y: t ? tete + corps * 1.14 + (libre - corps * 1.2) * .35 : tete + corps * 1.04, corps });
    };
    const pousser = () => S.changer({ cx: v.cx, cy: v.cy, zoom: v.zoom, vent: v.vent, dx: v.dx, dy: v.dy, chaleur: .6, fen: [v.x0, v.y0, v.x1, v.y1], champ: [.725, .816, .31] });
    const ecrire = duree => {
      if (ecriture) ecriture.kill();
      const o = { k: 0 };
      ecriture = gsap.to(o, { k: 1.1, duration: duree, ease: 'none', onUpdate: () => S.ecrire(o.k) });
    };

    let tl;
    const ardoises = $$('.ardoise');
    const construire = () => {
      if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
      const t = debout(), d = v.depart;
      gsap.set(v, { ...d, vent: 0, dx: 0, dy: 0 }); gsap.set(ardoises, { opacity: 0 }); gsap.set('.ouverture', { opacity: 1, y: 0 });
      tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: pousser, scrollTrigger: { trigger: '.recit', start: 'top top', end: 'bottom bottom', scrub: .6 } });
      tl.to(v, { vent: 1.3, duration: .9 }, .05)
        .to('.ouverture', { opacity: 0, y: -40, duration: .3 }, .15)
        .set('.ouverture', { visibility: 'hidden' }, .46)
        .to(v, { x0: 0, y1: 1, duration: .75, ease: 'power2.inOut' }, .2);
      ARRETS.forEach(([x, y, zo, zt, haut], i) => {
        const g = x > .5, a = 1 + i, el = ardoises[i];
        el.classList.toggle('gauche', g); el.classList.toggle('haut', !!haut);
        tl.to(v, { cx: x, cy: y, zoom: t ? zt * Math.min(1, H / 740) : zo, dx: t ? 0 : g ? -.17 : .17, dy: t ? (haut ? -.1 : y < .3 ? .17 : .11) : 0, duration: .62, ease: 'power2.inOut' }, a - .22)
          .fromTo(el, { opacity: 0, yPercent: t ? 18 : -36, rotation: g ? 3 : -3 }, { opacity: 1, yPercent: t ? 0 : -50, rotation: g ? 1.5 : -1.5, duration: .2, ease: 'power2.out' }, a + .22)
          .to(el, { opacity: 0, yPercent: t ? -12 : -64, duration: .16 }, a + .74);
      });
      tl.to(v, { cx: .5, cy: .52, zoom: 1.02, dx: 0, dy: 0, duration: .7, ease: 'power2.inOut' }, 6.8).to({}, { duration: .12 });
      pousser();
    };
    $('#sucrer').hidden = false; mesurer(); construire();
    let l0 = L, h0 = innerHeight;
    addEventListener('resize', () => {
      if (!S) return; // la barre d'adresse du telephone change la hauteur : on l'ignore
      if (scene.clientWidth === l0 && Math.abs(innerHeight - h0) < 130) return;
      l0 = scene.clientWidth; h0 = innerHeight; mesurer(); construire(); ecrire(.4);
    });

    // le doigt ou la souris saupoudre, tant que l'ouverture est a l'ecran
    let avant = null;
    const debut = () => scrollY < innerHeight * .5;
    scene.addEventListener('pointerdown', e => { avant = [e.clientX, e.clientY]; });
    scene.addEventListener('pointermove', e => {
      const p = [e.clientX, e.clientY - scene.getBoundingClientRect().top];
      if (S && avant && debut()) { // la dose suit la distance : meme trainee, geste lent ou rapide
        const r = etroit() ? 32 : 50, d = Math.hypot(p[0] - avant[0], p[1] - avant[1]);
        S.passer(avant, p, r, .42 * Math.min(1, d / r));
      }
      avant = p;
    });
    scene.addEventListener('pointerleave', () => { avant = null; });
    const bouton = $('#sucrer');
    bouton.addEventListener('click', () => {
      ecrire(.9);
      const o = { k: 0 }; let n = 0; // comme un tamis : des touches legeres au hasard, de haut en bas
      gsap.to(o, { k: 1, duration: 1.3, ease: 'none', onUpdate() {
        for (; n < 110 * o.k; n++) { // nombre fixe : meme dose sur un telephone lent ou rapide
          const q = [L * (v.x0 + (1 - v.x0) * Math.random()), H * (v.y0 + (v.y1 - v.y0) * Math.min(1, o.k * .85 + Math.random() * .25))];
          S.passer(q, q, L * (etroit() ? .1 : .055), .26);
        }
      } });
    });

    toile.addEventListener('webglcontextlost', () => { // carte graphique perdue : la photo fixe et la liste reviennent
      S = null; if (ecriture) ecriture.kill(); tl.scrollTrigger.kill(); tl.kill();
      racine.classList.remove('anime'); $('#sucrer').hidden = true;
      gsap.set([...ardoises, '.ouverture'], { clearProps: 'all' }); ScrollTrigger.refresh();
    });
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(scene);
    gsap.ticker.add(() => { if (visible && S) S.dessiner(); });
    ecrire(1.5);
    gsap.from('.ouverture > *', { y: 28, duration: .7, stagger: .08, ease: 'power3.out' });
  }

  /* ---------- 2. Les apparitions au defilement ---------- */
  function apparitions() {
    if (calme) return;
    const monter = (cible, o) => gsap.from(cible, Object.assign({ y: 36, opacity: 0, duration: .8, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: cible, start: 'top 86%', once: true } }, o));
    ['.mamans .texte > *', '.poudre .texte > *', '.citron .texte > *', '.intro > *', '.commande > *', '.panneau > *', '.sale .texte > :not(.prix)', '.venir .texte > *'].forEach(s => $$(s).forEach(e => monter(e)));
    gsap.from('.villes li', { rotation: i => i % 2 ? 22 : -22, opacity: 0, duration: 1.6, ease: 'elastic.out(1,.35)', stagger: .09, scrollTrigger: { trigger: '.villes', start: 'top 88%', once: true } }); // les cadres se balancent
    gsap.from('.prix li', { x: -40, opacity: 0, duration: .6, ease: 'power3.out', stagger: .06, scrollTrigger: { trigger: '.prix', start: 'top 82%', once: true } });
    gsap.from('.gateau', { y: 60, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: .8, ease: 'back.out(1.5)', stagger: { each: .04, from: 'random' }, clearProps: 'transform', scrollTrigger: { trigger: '.plateau', start: 'top 80%', once: true } });
    [['.mur img', 1.18], ['.lieu img', 1.15], ['.tas img', 1.22], ['.roules img', 1.2], ['.etal img', 1.08]].forEach(([s, k]) => $$(s).forEach(e =>
      gsap.fromTo(e, { scale: k }, { scale: 1, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'bottom 40%', scrub: true } })));
    gsap.fromTo('.main', { xPercent: 62, rotation: -9 }, { xPercent: 0, rotation: 0, transformOrigin: '100% 60%', ease: 'power1.out', scrollTrigger: { trigger: '.citron', start: 'top 85%', end: 'top 5%', scrub: .6 } });
    gsap.fromTo('.carreaux', { backgroundPositionX: '0px' }, { backgroundPositionX: '-240px', ease: 'none', scrollTrigger: { trigger: '.carreaux', start: 'top bottom', end: 'bottom top', scrub: true } });
    if (!etroit()) gsap.fromTo('.nacre', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.fetes', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.geant', { yPercent: 45, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.pied', start: 'top bottom', end: 'top 55%', scrub: .5 } });
  }

  /* ---------- 3. La video : seulement a l'ecran, avec un bouton pour l'arreter ---------- */
  function film() {
    const f = $('#film'), b = $('#lecture'); let voulu = !calme;
    const dire = () => { b.textContent = f.paused ? 'Lancer la vidéo' : 'Mettre en pause'; };
    f.addEventListener('play', dire); f.addEventListener('pause', dire);
    b.addEventListener('click', () => { voulu = f.paused; voulu ? f.play() : f.pause(); });
    new IntersectionObserver(([e]) => { e.isIntersecting && voulu ? f.play().catch(() => {}) : f.pause(); }, { threshold: .25 }).observe(f);
  }

  /* ---------- 4. La boite ---------- */
  function boite() {
    const MAX = 24, noms = {}, choix = []; let vides = null; // choix : liste ordonnee de cles
    const cases = $('#cases'), compte = $('#compte'), message = $('#message'), envoyer = $('#envoyer'), objet = $('#objet'), date = $('#date');
    const nb = k => choix.filter(c => c === k).length;
    const boutons = $$('.gateau');
    boutons.forEach(b => { noms[b.dataset.g] = b.querySelector('span').textContent; });
    const fin = s => s.replace(/ (?=[:?!€h])/g, '\u00a0').replace(/(\d) h (\d)/g, '$1\u00a0h\u00a0$2'); // espaces insecables a l'ecran
    const jour = d => new Date(d + 'T12:00:00');
    const local = new Date(); date.min = [local.getFullYear(), String(local.getMonth() + 1).padStart(2, '0'), String(local.getDate()).padStart(2, '0')].join('-');

    function texte() {
      if (!choix.length) return '';
      const occ = $('input[name=occasion]:checked').value;
      const quand = date.value && date.validity.valid ? 'le ' + jour(date.value).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/ 1 /, ' 1er ') : '';
      return `Bonjour, je voudrais une boîte de ${choix.length} gâteau${choix.length > 1 ? 'x' : ''}${occ ? ' pour ' + occ : ''}${quand ? (occ ? ', ' : ' pour ') + quand : ''} :\n`
        + Object.keys(noms).filter(nb).map(k => `${nb(k)} × ${noms[k]}`).join('\n') + '\nEst-ce possible ? Merci !';
    }
    function peindre(note) {
      objet.classList.remove('fermee');
      const n = choix.length, places = Math.max(12, Math.min(MAX, Math.ceil(n / 4) * 4));
      cases.replaceChildren(...Array.from({ length: places }, (_, i) => {
        const li = document.createElement('li'), k = choix[i];
        if (k) {
          const b = document.createElement('button'), im = new Image();
          b.type = 'button'; b.setAttribute('aria-label', 'Retirer : ' + noms[k]); im.src = `images/gateaux/${k}.webp`; im.alt = '';
          b.append(im); b.addEventListener('click', () => retirer(i)); li.append(b);
        } else li.setAttribute('aria-hidden', 'true');
        return li;
      }));
      boutons.forEach(b => {
        const q = nb(b.dataset.g), m = b.querySelector('b'); m.hidden = !q; m.textContent = q || '';
        m.setAttribute('aria-hidden', 'true');
        b.setAttribute('aria-label', 'Ajouter : ' + noms[b.dataset.g] + (q ? `, ${q} dans la boîte` : ''));
      });
      compte.textContent = fin(note || (n ? `${n} gâteau${n > 1 ? 'x' : ''} dans votre boîte.${n < MAX ? '' : ' Pour une plus grande commande, appelez-nous.'}` : 'Votre boîte est vide.'));
      const t = texte(); message.textContent = fin(t) || 'Choisissez au moins un gâteau.';
      const lundi = date.value && jour(date.value).getDay() === 1 ? fin('La rue Belin est fermée le lundi : choisissez plutôt un autre jour.') : '';
      if ($('#alerte').textContent !== lundi) $('#alerte').textContent = lundi;
      envoyer.href = 'sms:+33768182653' + (t ? '?&body=' + encodeURIComponent(t) : '');
      const p = $('#pouce-boite'); p.textContent = n ? `Ma boîte (${n})` : 'Ma boîte'; p.href = n ? '#objet' : '#boite';
      if (n) vides = null;
      $('#vider').textContent = vides ? 'Annuler' : 'Vider';
    }
    function ajouter(k, depuis) {
      if (choix.length >= MAX) return peindre();
      choix.push(k); peindre();
      const arrivee = cases.children[choix.length - 1].querySelector('img');
      if (calme || !depuis) return;
      const a = depuis.getBoundingClientRect(), b = arrivee.getBoundingClientRect();
      const barre = $('#pouce-boite'), c = barre.getBoundingClientRect();
      if (c.width && (b.top > c.top || b.bottom < 0)) { // telephone : la boite est hors de l'ecran, le gateau file dans la barre
        const vol = depuis.cloneNode(); vol.removeAttribute('loading');
        Object.assign(vol.style, { position: 'fixed', zIndex: 30, left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', pointerEvents: 'none' });
        document.body.append(vol);
        gsap.to(vol, { x: c.left + c.width / 2 - a.left - a.width / 2, y: c.top + c.height / 2 - a.top - a.height / 2, scale: .25, rotation: 40, duration: .45, ease: 'power2.in', onComplete() { vol.remove(); gsap.fromTo(barre, { scale: 1.14 }, { scale: 1, duration: .45, ease: 'back.out(3)', clearProps: 'transform' }); } });
        return;
      }
      if (b.top > innerHeight || b.bottom < 0) return gsap.fromTo(depuis, { scale: .8 }, { scale: 1, duration: .5, ease: 'back.out(3)', clearProps: 'transform' });
      gsap.from(arrivee, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: a.width / b.width, rotation: -40, duration: .55, ease: 'power3.out', clearProps: 'transform' });
    }
    function retirer(i) {
      const nom = noms[choix[i]]; choix.splice(i, 1);
      peindre(`${nom} : retiré. Il en reste ${choix.length}.`);
      const suite = cases.querySelectorAll('button')[Math.min(i, choix.length - 1)]; // le clavier garde sa place
      (suite || boutons[0]).focus({ preventScroll: true });
    }
    boutons.forEach(b => b.addEventListener('click', () => ajouter(b.dataset.g, b.querySelector('img'))));
    $('#vider').addEventListener('click', () => { // un second appui rend la boite
      if (vides) choix.push(...vides); else if (choix.length) vides = choix.splice(0);
      peindre(vides && !choix.length ? 'Boîte vidée. « Annuler » la rend.' : '');
    });
    $('#hasard').addEventListener('click', () => {
      const deja = choix.length, but = Math.min(MAX, Math.max(12, Math.ceil((deja + 1) / 4) * 4)); // complete sans rien effacer
      choix.push(...gsap.utils.shuffle(Object.keys(noms).filter(k => !nb(k))).concat(gsap.utils.shuffle(Object.keys(noms))).slice(0, but - deja)); peindre();
      if (!calme) gsap.from([...cases.querySelectorAll('img')].slice(deja), { y: -70, rotation: 30, opacity: 0, duration: .5, ease: 'back.out(1.6)', stagger: .035, clearProps: 'all' });
    });
    $('#commande').addEventListener('input', () => peindre());
    $('#commande').addEventListener('submit', e => e.preventDefault());
    const vide = () => { compte.textContent = 'Votre boîte est vide\u00a0: touchez un gâteau pour commencer.'; $('.plateau').scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' }); };
    envoyer.addEventListener('click', e => { if (!choix.length) { e.preventDefault(); vide(); } else objet.classList.add('fermee'); });
    $('#copier').addEventListener('click', async e => {
      if (!choix.length) return vide();
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(texte()); b.textContent = 'Message copié'; objet.classList.add('fermee'); }
      catch { getSelection().selectAllChildren(message); b.textContent = 'Message sélectionné, copiez-le'; }
      setTimeout(() => { b.textContent = 'Copier le message'; }, 2500);
    });
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) { // a l'ordinateur, on copie ; au telephone, on envoie
      const c = $('#copier'); c.className = 'bouton encre'; envoyer.className = 'lien'; envoyer.before(c); $('#numero').hidden = false;
    }
    peindre();
  }

  /* ---------- 5. La feuille d'or : des eclats s'allument autour du doigt ---------- */
  function eclats() {
    if (calme) return;
    const zone = $('.fetes'), c = $('#eclat'), x = c.getContext('2d'); let L, H, pts = [], vu = false;
    const lum = { x: .5, y: .4 }, vers = { x: .5, y: .4 };
    const taille = () => {
      const d = Math.min(devicePixelRatio || 1, 2); L = c.clientWidth; H = c.clientHeight; c.width = L * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      pts = Array.from({ length: Math.round(L * H / 3200) }, () => ({ x: Math.random() * L, y: Math.random() * H, r: 4 + Math.random() ** 3 * 26, p: Math.random() * 6.3, v: 1 + Math.random() * 3 }));
    };
    zone.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); vers.x = (e.clientX - r.left) / r.width; vers.y = (e.clientY - r.top) / r.height; });
    ScrollTrigger.create({ trigger: zone, start: 'top bottom', end: 'bottom top', onUpdate: s => { vers.x = .15 + .7 * s.progress; vers.y = .25 + .5 * s.progress; } });
    new IntersectionObserver(([e]) => { vu = e.isIntersecting; }).observe(zone);
    addEventListener('resize', taille); taille();
    gsap.ticker.add(t => {
      if (!vu) return;
      lum.x += (vers.x - lum.x) * .07; lum.y += (vers.y - lum.y) * .07;
      x.clearRect(0, 0, L, H);
      const R = Math.max(260, Math.min(L, H) * .42);
      for (const p of pts) {
        const d = Math.hypot(p.x - lum.x * L, p.y - lum.y * H) / R; if (d > 1) continue;
        const a = (1 - d) ** 1.4 * Math.max(0, Math.sin(t * p.v + p.p)), r = p.r * a; if (r < .4) continue;
        x.fillStyle = p.r > 9 ? '#fffbe8' : '#ffe08a';
        x.beginPath(); x.moveTo(p.x, p.y - r); x.quadraticCurveTo(p.x, p.y, p.x + r, p.y); x.quadraticCurveTo(p.x, p.y, p.x, p.y + r); x.quadraticCurveTo(p.x, p.y, p.x - r, p.y); x.quadraticCurveTo(p.x, p.y, p.x, p.y - r); x.fill();
      }
    });
  }

  /* ---------- 5 bis. Il neige du sucre sur les croissants, plus fort quand on defile vite ---------- */
  function neige() {
    if (calme) return;
    const c = $('#neige'), x = c.getContext('2d'); let L, H, g = [], vu = false, force = 0;
    const taille = () => {
      const d = (etroit() ? 1 : Math.min(devicePixelRatio || 1, 1.5)); L = c.clientWidth; H = c.clientHeight; c.width = L * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
      g = Array.from({ length: Math.min(420, Math.round(L * H / 2600)) }, () => ({ x: Math.random() * L, y: Math.random() * H, r: .6 + Math.random() ** 3 * 3.2, v: .6 + Math.random() * 1.6, p: Math.random() * 6.3 }));
    };
    new IntersectionObserver(([e]) => { vu = e.isIntersecting; }).observe(c);
    ScrollTrigger.create({ trigger: '.poudre', start: 'top bottom', end: 'bottom top', onUpdate: s => { force = Math.min(9, Math.abs(s.getVelocity()) / 220); } });
    addEventListener('resize', taille); taille();
    gsap.ticker.add((t, dt) => {
      if (!vu) return;
      force *= .96; x.clearRect(0, 0, L, H); x.fillStyle = '#fff'; x.beginPath();
      for (const p of g) {
        p.y += p.v * (1 + force) * dt / 16; p.x += Math.sin(t * .8 + p.p) * .35;
        if (p.y > H + 4) { p.y = -4; p.x = Math.random() * L; }
        x.moveTo(p.x + p.r, p.y); x.arc(p.x, p.y, p.r, 0, 6.3);
      }
      x.fill();
    });
  }

  /* ---------- 6. Ouvert ou ferme, a l'heure de Paris ---------- */
  function horaires() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(q => [q.type, q.value]));
    const m = +p.hour * 60 + +p.minute, j = p.weekday, lundi = j === 'Mon';
    const dit = 'D’après ses horaires habituels : ' + (!lundi && m >= 510 && m < 1260 ? 'ouvert, jusqu’à 21 h.'
      : !lundi && m < 510 ? 'fermé, ouvre à 8 h 30.' : j === 'Sun' || lundi ? 'fermé, ouvre mardi à 8 h 30.' : 'fermé, ouvre demain à 8 h 30.');
    $('#ouvert').textContent = dit.replace(/ :/, '\u00a0:').replace(/(\d) h/g, '$1\u00a0h').replace(/h (\d)/g, 'h\u00a0$1');
  }

  boite(); film(); horaires(); setInterval(horaires, 60000); eclats(); neige();
  const photo = $('#photo-boite');
  const pret = calme ? Promise.resolve() : Promise.all([photo.decode(), document.fonts.load('100px Rakkas', 'سكّر'), document.fonts.load('40px Rakkas', 'Le goût'), document.fonts.load('500 20px Alegreya', 'Le goût')]).then(recit).catch(() => {});
  pret.then(() => { apparitions(); ScrollTrigger.refresh(); racine.classList.add('pret'); });
})();
