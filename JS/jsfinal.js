// ═══════════════════════════════════════
//  jsfinal.js — Página final con Supabase
// ═══════════════════════════════════════

document.addEventListener('DOMContentLoaded', async () => {

  /* ── CARGAR CONFIGURACIÓN DESDE SUPABASE ── */
  let c = {};
  try {
    c = await getContenido();
  } catch(e) {
    console.warn('Sin conexión, usando valores por defecto');
  }

  // ── COLORES DINÁMICOS ──
  try {
    const c1 = c.app_color1 || '#ff758c';
    const c2 = c.app_color2 || '#ff7eb3';
    document.body.style.backgroundImage = [
      `linear-gradient(135deg, ${c1}22 0%, #0a0a0a 40%, #0a0a0a 60%, ${c2}22 100%)`,
      'linear-gradient(#0f0f0f 1px, transparent 1px)',
      'linear-gradient(to right, #0f0f0f 1px, transparent 1px)'
    ].join(', ');
    document.body.style.backgroundSize = '100% 100%, 3.333vmin 3.333vmin, 3.333vmin 3.333vmin';
    document.body.style.backgroundColor = '#0a0a0a';
  } catch(e) {}

  // ── FONDO DINÁMICO ──
  try {
    const fondoNombre = c.fondo_final || null;
    if (fondoNombre) {
      const fondoUrl = sb.getFileUrl(`fondo/${fondoNombre}`);
      document.body.style.backgroundImage = `url('${fondoUrl}')`;
      document.body.style.backgroundSize  = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundRepeat   = 'no-repeat';
      document.body.style.backgroundColor = 'rgba(0,0,0,0)';
      const canvas = document.getElementById('bg-canvas');
      if (canvas) canvas.style.opacity = '0.3';
    }
  } catch(e) {
    console.warn('No se pudo cargar fondo dinámico');
  }

  // ── TEXTOS DINÁMICOS ──
  // final_nombre se usa para ambos modos (el admin guarda rel_nombre → final_nombre)
  const nameTitle = document.getElementById('name-title');
  if (nameTitle) nameTitle.textContent = c.final_nombre || 'Nombre';

  // Overlay cumpleaños
  const overlayTitulo = document.getElementById('overlay-titulo');
  const overlayMsg    = document.getElementById('overlay-msg');
  if (overlayTitulo) overlayTitulo.textContent = c.cumple_overlay_titulo || 'Nació una persona que lo cambiaría todo';
  if (overlayMsg)    overlayMsg.textContent    = c.cumple_overlay_msg    || 'Feliz cumpleaños ♡';

  // ── FECHAS ──
  const cumpleDia = parseInt(c.cumple_dia || '29');
  const cumpleMes = parseInt(c.cumple_mes || '4') - 1; // 0-indexed

  // tipo_contador: 'cumple' o 'relacion'
  const tipoContador  = c.tipo_contador  || 'cumple';
  const fechaRelacion = (c.fecha_relacion && c.fecha_relacion.trim()) ? c.fecha_relacion.trim() : null;

  // ── LABEL DEL CONTADOR ──
  const countdownLabel = document.getElementById('countdown-label');
  if (countdownLabel) {
    if (tipoContador === 'relacion') {
      countdownLabel.textContent = c.final_label_contador || 'Tiempo juntos ❤️';
    } else {
      countdownLabel.textContent = c.final_label_contador || 'Días para tu próximo cumpleaños';
    }
  }

  // ── FRASES (van DESPUÉS de tipoContador) ──
  const phrases = (tipoContador === 'relacion') ? [
    c.rel_frase1 || 'Gracias por estar a mi lado ❤️',
    c.rel_frase2 || 'Cada día contigo es especial 🌸',
    c.rel_frase3 || 'Eres mi persona favorita ♡',
    c.rel_frase4 || 'Te quiero más cada segundo 💕',
    c.rel_frase5 || 'Juntos es mejor ✨'
  ] : [
    c.final_frase1 || 'Únic@ eres',
    c.final_frase2 || 'Ten un bonito dia 🌸',
    c.final_frase3 || 'Feliz cumpleaños ♡',
    c.final_frase4 || 'Hoy es tu día especial 🦇',
    c.final_frase5 || 'Hoy tendras un gran dia ✨'
  ];

  const bdayPhrases = [
    'Hoy es tu día 🌸',
    'El mundo celebra que existes ♡',
    'Feliz cumpleaños 🦇',
    'Hoy tendras un gran dia ✨',
    'Que este año sea tuyo ✨'
  ];

  /* ── ANIMACIÓN SELECCIONADA ── */
  const animacion = c.app_animacion || 'lirio';

  // ── IMAGEN ESPECIAL ──
  let animFinal = animacion;
  try {
    const archivosEspecial = await sb.listFiles('especial');
    const archivoReal = archivosEspecial && archivosEspecial.find(f => f.name && /\.(png|jpg|jpeg|webp)$/i.test(f.name));

    if (archivoReal) {
      const imgUrl = sb.getFileUrl(`especial/${archivoReal.name}`);
      const imgEl  = document.getElementById('anim-especial');
      if (imgEl) {
        imgEl.onload = () => { imgEl.style.opacity = '0'; };
        imgEl.src = imgUrl;
        const auraColor = c.color_aura || '#ff4d6d';
        imgEl.style.filter = `drop-shadow(0 0 25px ${auraColor}) drop-shadow(0 0 50px ${auraColor}88) drop-shadow(0 0 8px ${auraColor}44)`;
      }
      if (animacion === 'especial') animFinal = 'especial';
    } else {
      if (animacion === 'especial') animFinal = 'lirio';
    }
  } catch(e) {
    console.warn('No se pudo cargar imagen especial', e);
    if (animacion === 'especial') animFinal = 'lirio';
  }

  initAnimacion(animFinal);

  /* ── CANVAS ESTRELLAS ── */
  const canvas = document.getElementById('bg-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 130 }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 1.4 + 0.3,
      dx: (Math.random()-.5)*.5,
      dy: (Math.random()-.5)*.5,
      a: Math.random()*.5+.4
    }));

    (function animateStars() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach(s => {
        ctx.save(); ctx.globalAlpha = s.a;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(255,182,200,0.85)';
        ctx.shadowColor = '#ffb6d5'; ctx.shadowBlur = 3;
        ctx.fill(); ctx.restore();
        s.x += s.dx; s.y += s.dy;
        if (s.x<0||s.x>canvas.width)  s.dx*=-1;
        if (s.y<0||s.y>canvas.height) s.dy*=-1;
      });
      requestAnimationFrame(animateStars);
    })();
  }

  /* ── INIT ANIMACIÓN ── */
  function initAnimacion(tipo) {
    ['anim-lirio','anim-kitty','anim-spider','anim-batman','anim-especial'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.style.opacity = '0'; }
    });

    switch(tipo) {
      case 'lirio':    setTimeout(bloomLily,     500); break;
      case 'kitty':    setTimeout(bloomKitty,    500); break;
      case 'spider':   setTimeout(bloomSpider,   500); break;
      case 'batman':   setTimeout(bloomBatman,   500); break;
      case 'especial': setTimeout(bloomEspecial, 500); break;
      default:         setTimeout(bloomLily,     500);
    }
  }

  /* ══════════════════════════
     ANIMACIÓN: LIRIO (SVG original)
  ══════════════════════════ */
  function bloomLily() {
    const svg = document.getElementById('anim-lirio');
    if (!svg) return;
    svg.style.display = 'block';
    svg.style.width   = 'min(55vmin, 340px)';
    svg.style.height  = 'min(55vmin, 340px)';
    svg.style.filter  = 'drop-shadow(0 0 18px rgba(255,117,140,0.5))';
    svg.style.opacity = '0';
    svg.style.transition = 'opacity 0.8s ease';

    setTimeout(() => { svg.style.opacity = '1'; }, 100);

    const petalOrder = ['p1','p2','p4','p3','p5','p6'];
    const delay = 300;
    petalOrder.forEach((id, i) => {
      setTimeout(() => {
        const petal = document.getElementById(id);
        if (!petal) return;
        petal.style.opacity = '1';
        const baseRotation = [0,60,120,180,240,300][i];
        petal.style.transformOrigin = '150px 175px';
        petal.style.transform = `rotate(${baseRotation}deg) scaleY(1)`;
      }, delay + i * 320);
    });

    setTimeout(() => {
      const stamens = document.getElementById('stamens');
      if (stamens) stamens.style.opacity = '1';
      launchPetalConfetti();
    }, delay + 6*320 + 400);

    afterAnimation(delay, phrases, bdayPhrases);
  }

  /* ══════════════════════════
     ANIMACIÓN: HELLO KITTY
  ══════════════════════════ */
  function bloomKitty() {
    const el = document.getElementById('anim-kitty');
    if (!el) return;
    el.style.display = 'block';
    el.style.opacity = '0';
    el.style.transform = 'scale(0.3) rotate(-15deg)';
    el.style.transition = 'opacity 0.6s ease, transform 0.9s cubic-bezier(0.34,1.5,0.64,1)';
    setTimeout(() => { el.style.opacity = '1'; el.style.transform = 'scale(1) rotate(0deg)'; }, 100);
    setTimeout(() => {
      el.style.transition = 'none';
      el.style.animation = 'floatAnim 4s ease-in-out infinite';
      launchPetalConfetti();
    }, 1100);
    afterAnimation(1200, phrases, bdayPhrases);
  }

  /* ══════════════════════════
     ANIMACIÓN: SPIDERMAN
  ══════════════════════════ */
  function bloomSpider() {
    const el = document.getElementById('anim-spider');
    if (!el) return;
    el.style.display = 'block';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-80px) scale(0.7)';
    el.style.transition = 'opacity 0.5s ease, transform 0.8s cubic-bezier(0.34,1.3,0.64,1)';
    setTimeout(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0) scale(1)'; }, 100);
    setTimeout(() => {
      el.style.transition = 'none';
      el.style.animation = 'spiderBreathe 3s ease-in-out infinite';
      launchPetalConfetti();
    }, 1000);
    afterAnimation(1100, phrases, bdayPhrases);
  }

  /* ══════════════════════════
     ANIMACIÓN: BATMAN
  ══════════════════════════ */
  function bloomBatman() {
    const el = document.getElementById('anim-batman');
    if (!el) return;
    el.style.display = 'block';
    el.style.opacity = '0';
    el.style.transform = 'scale(0.1)';
    el.style.transition = 'opacity 0.4s ease, transform 1.2s cubic-bezier(0.34,1.2,0.64,1)';
    setTimeout(() => { el.style.opacity = '1'; el.style.transform = 'scale(1)'; }, 100);
    setTimeout(() => {
      el.style.transition = 'none';
      el.style.animation = 'batmanHover 4s ease-in-out infinite';
      launchPetalConfetti();
    }, 1400);
    afterAnimation(1500, phrases, bdayPhrases);
  }

  /* ══════════════════════════
     ANIMACIÓN: IMAGEN ESPECIAL
  ══════════════════════════ */
  function bloomEspecial() {
    const el = document.getElementById('anim-especial');
    if (!el || !el.src) {
      bloomLily();
      return;
    }
    el.style.display = 'block';
    el.style.opacity = '0';
    el.style.transform = 'scale(0.3) rotate(-10deg)';
    el.style.transition = 'opacity 0.7s ease, transform 1s cubic-bezier(0.34,1.4,0.64,1)';

    setTimeout(() => {
      el.style.opacity = '1';
      el.style.transform = 'scale(1) rotate(0deg)';
    }, 100);

    setTimeout(() => {
      el.style.transition = 'none';
      el.style.animation = 'floatAnim 4s ease-in-out infinite';
      launchPetalConfetti();
    }, 1200);

    afterAnimation(1300, phrases, bdayPhrases);
  }

  /* ── DESPUÉS DE ANIMAR ── */
  function afterAnimation(totalDelay, phrases, bdayPhrases) {
    setTimeout(() => {
      const title = document.getElementById('name-title');
      if (title) title.classList.add('visible');
    }, 300);

    setTimeout(() => {
      const phraseEl = document.getElementById('phrase');
      if (!phraseEl) return;
      phraseEl.classList.add('visible');

      // ✅ FIX: usar tipoContador para elegir frases, no solo isHerBirthday
      const frasesAMostrar = (tipoContador === 'relacion')
        ? phrases
        : (isHerBirthday() ? bdayPhrases : phrases);

      typePhrases(phraseEl, frasesAMostrar, 0);
    }, totalDelay + 400);

    setTimeout(() => {
      const cd = document.getElementById('countdown-wrap');
      if (cd) cd.classList.add('visible');
    }, totalDelay + 900);
  }

  /* ── TYPING ── */
  function typePhrases(el, arr, idx) {
    if (idx >= arr.length) idx = 0;
    typeText(el, arr[idx], () => {
      setTimeout(() => typePhrases(el, arr, idx+1), 1800);
    });
  }

  function typeText(el, text, cb) {
    el.textContent = '';
    let i = 0;
    function type() {
      if (i < text.length) { el.textContent += text[i++]; setTimeout(type, 75); }
      else if (cb) setTimeout(cb, 600);
    }
    type();
  }

  /* ── CONFETI ── */
  function launchPetalConfetti() {
    const emojis = ['🌸','💕','✨','🌷','🦇'];
    for (let i = 0; i < 30; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'petal-confetti';
        el.textContent = emojis[Math.floor(Math.random()*emojis.length)];
        el.style.left = Math.random()*100+'vw';
        el.style.top  = '-30px';
        el.style.animationDuration = (3+Math.random()*3)+'s';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 7000);
      }, i*80);
    }
  }

  /* ── CUMPLEAÑOS ── */
  function isHerBirthday() {
    const now = new Date();
    return now.getMonth() === cumpleMes && now.getDate() === cumpleDia;
  }

  function showBdayOverlay() {
    const overlay = document.getElementById('bday-overlay');
    if (overlay) {
      overlay.style.display = 'flex';
      launchPetalConfetti();
      setTimeout(launchPetalConfetti, 2500);
      setTimeout(launchPetalConfetti, 5000);
    }
  }

  window.closeBdayOverlay = function() {
    const overlay = document.getElementById('bday-overlay');
    if (overlay) {
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity 0.6s ease';
      setTimeout(() => overlay.style.display = 'none', 600);
    }
  };

  /* ══════════════════════════
     CONTADOR INTELIGENTE
  ══════════════════════════ */

  function getNextBirthday() {
    const now  = new Date();
    let year   = now.getFullYear();
    let next   = new Date(year, cumpleMes, cumpleDia);
    if (now >= next) next = new Date(year+1, cumpleMes, cumpleDia);
    return next;
  }

  function updateCountdown() {
    const now     = new Date();
    const isBday  = isHerBirthday();
    const cdBoxes = document.getElementById('countdown-boxes');
    const cdLabel = document.getElementById('countdown-label');
    const bdayMsg = document.getElementById('bday-msg');
    const cdDays  = document.getElementById('cd-days');
    const cdHours = document.getElementById('cd-hours');
    const cdMins  = document.getElementById('cd-mins');
    const cdSecs  = document.getElementById('cd-secs');

    if (!cdDays) return;

    // ── MODO RELACIÓN ──
    if (tipoContador === 'relacion') {
      if (!fechaRelacion) {
        cdDays.textContent  = '?';
        cdHours.textContent = '??';
        cdMins.textContent  = '??';
        cdSecs.textContent  = '??';
        if (cdLabel) cdLabel.textContent = 'Configura la fecha de relación ❤️';
        return;
      }

      const partes = fechaRelacion.split('-');
      const inicio = new Date(parseInt(partes[0]), parseInt(partes[1]) - 1, parseInt(partes[2]), 0, 0, 0);
      const diff   = now - inicio;

      if (diff < 0) {
        if (cdLabel) cdLabel.textContent = '¡Falta poco! ❤️';
        cdDays.textContent  = '0';
        cdHours.textContent = '00';
        cdMins.textContent  = '00';
        cdSecs.textContent  = '00';
        return;
      }

      const totalSecs  = Math.floor(diff / 1000);
      const days       = Math.floor(totalSecs / 86400);
      const hours      = Math.floor((totalSecs % 86400) / 3600);
      const mins       = Math.floor((totalSecs % 3600) / 60);
      const secs       = totalSecs % 60;

      cdDays.textContent  = days;
      cdHours.textContent = String(hours).padStart(2,'0');
      cdMins.textContent  = String(mins).padStart(2,'0');
      cdSecs.textContent  = String(secs).padStart(2,'0');

      if (cdLabel) cdLabel.textContent = c.final_label_contador || 'Tiempo juntos ❤️';
      if (bdayMsg) bdayMsg.style.display = 'none';
      if (cdBoxes) cdBoxes.style.display = 'flex';

      [cdDays,cdHours,cdMins,cdSecs].forEach(el => el.classList.remove('urgent'));
      return;
    }

    // ── MODO CUMPLEAÑOS (default) ──
    if (isBday) {
      if (cdBoxes) cdBoxes.style.display = 'none';
      if (cdLabel) cdLabel.style.display = 'none';
      if (bdayMsg) {
        bdayMsg.style.display = 'block';
        bdayMsg.innerHTML = `🌸 ¡Feliz Cumpleaños! 🌸<br>
          <span style="font-size:0.7em;opacity:0.8;font-family:'Cormorant Garamond',serif;font-style:italic;">
            ${c.final_nombre || 'Mi amor'} ♡
          </span>`;
      }
      return;
    }

    const diff  = getNextBirthday() - now;
    const days  = Math.floor(diff / (1000*60*60*24));
    const hours = Math.floor((diff / (1000*60*60)) % 24);
    const mins  = Math.floor((diff / (1000*60)) % 60);
    const secs  = Math.floor((diff / 1000) % 60);

    cdDays.textContent  = days;
    cdHours.textContent = String(hours).padStart(2,'0');
    cdMins.textContent  = String(mins).padStart(2,'0');
    cdSecs.textContent  = String(secs).padStart(2,'0');

    if (cdBoxes) cdBoxes.style.display = 'flex';
    if (cdLabel) cdLabel.style.display = 'block';

    [cdDays,cdHours,cdMins,cdSecs].forEach(el => {
      el.classList.toggle('urgent', days < 7);
    });
  }

  /* ── INIT ── */
  updateCountdown();
  setInterval(updateCountdown, 1000);

  if (isHerBirthday()) {
    setTimeout(showBdayOverlay, 3500);
  }

}); // fin DOMContentLoaded

/* ═══════════════════════════════════════
   MÚSICA — Playlist hasta 3 canciones
═══════════════════════════════════════ */
const music    = document.getElementById('bgmusic');
const musicBtn = document.getElementById('musicBtn');
let musicPlaying = localStorage.getItem('musicPlaying') === 'true';
let musicMuted   = localStorage.getItem('musicMuted')   === 'true';

// Playlist: se carga desde Supabase (carpeta musica/)
let playlist      = [];   // array de URLs
let playlistIndex = 0;    // canción actual

const PLAYLIST_LS = 'foriya_music_playlist';

async function initPlaylist() {
  if (!music) return;
  try {
    const archivos = await sb.listFiles('musica');
    if (!archivos || !archivos.length) {
      tryRestorePlaylistFromStorage();
      return;
    }
    // Máximo 3 canciones, orden por nombre
    playlist = archivos
      .filter(f => f.name && /\.(mp3|m4a|ogg|wav|aac)$/i.test(f.name))
      .slice(0, 3)
      .map(f => sb.getFileUrl(`musica/${f.name}`));
    try {
      localStorage.setItem(PLAYLIST_LS, JSON.stringify(playlist));
    } catch (e) { /* ignore */ }
    // Restaurar índice guardado
    const savedIdx = parseInt(localStorage.getItem('musicIndex') || '0');
    playlistIndex  = (savedIdx < playlist.length) ? savedIdx : 0;
    loadTrack(playlistIndex, false, true);
  } catch(e) {
    console.warn('Error cargando playlist', e);
    tryRestorePlaylistFromStorage();
  }
}

function tryRestorePlaylistFromStorage() {
  try {
    const raw = localStorage.getItem(PLAYLIST_LS);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || !saved.length) return;
    playlist = saved;
    const savedIdx = parseInt(localStorage.getItem('musicIndex') || '0');
    playlistIndex  = (savedIdx < playlist.length) ? savedIdx : 0;
    loadTrack(playlistIndex, false, true);
  } catch (e) { /* ignore */ }
}

function loadTrack(idx, autoplay = true, restoreTime = false) {
  if (!music || !playlist.length) return;
  playlistIndex = idx;
  localStorage.setItem('musicIndex', idx);
  // Limpiar tiempo guardado al cambiar pista para no restaurar el final de la anterior
  if (!restoreTime) localStorage.removeItem('musicTime');
  music.src = playlist[idx];
  music.load();
  if (restoreTime) {
    const savedTime = parseFloat(localStorage.getItem('musicTime') || '0');
    if (savedTime > 0) {
      music.addEventListener('loadedmetadata', () => {
        music.currentTime = Math.min(savedTime, music.duration - 1);
      }, { once: true });
    }
  }
  if (autoplay && musicPlaying) {
    music.muted = musicMuted;
    music.play().catch(()=>{});
  }
}

// Al terminar una canción, pasar a la siguiente
if (music) {
  music.addEventListener('ended', () => {
    const next = (playlistIndex + 1) % playlist.length;
    loadTrack(next, true, false); // false = no restaurar tiempo anterior
  });
  music.volume = 0.4;
  music.muted  = musicMuted;
}

// Cargar playlist al inicio
initPlaylist();

window.addEventListener('load', () => {
  if (music && musicPlaying) music.play().catch(()=>{});
});

document.addEventListener('click', function enableSound() {
  if (music) {
    music.muted = false;
    musicMuted  = false;
    if (musicPlaying) music.play().catch(()=>{});
  }
  document.removeEventListener('click', enableSound);
});

if (musicBtn) {
  musicBtn.addEventListener('click', () => {
    if (!music) return;
    if (!musicPlaying) {
      music.muted = false;
      music.play().catch(()=>{});
      musicPlaying = true;
      localStorage.setItem('musicPlaying', 'true');
      localStorage.setItem('musicMuted',   'false');
    } else {
      music.pause();
      musicPlaying = false;
      localStorage.setItem('musicPlaying', 'false');
    }
    updateButton(musicPlaying);
  });
}

if (music) {
  music.addEventListener('volumechange', () => {
    localStorage.setItem('musicMuted', music.muted);
  });
}

setInterval(() => {
  if (music && !music.paused) localStorage.setItem('musicTime', music.currentTime);
}, 1000);

window.addEventListener('beforeunload', () => {
  if (music) localStorage.setItem('musicTime', music.currentTime);
});

function updateButton(isPlaying) {
  if (!musicBtn) return;
  musicBtn.textContent = isPlaying ? '♫' : '♪';
  musicBtn.classList.toggle('playing', isPlaying);
}
updateButton(musicPlaying);

/* ── PWA ── */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('PWA lista 🔥', reg.scope))
      .catch(err => console.error('Error SW:', err));
  });
}
