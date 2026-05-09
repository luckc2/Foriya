document.addEventListener("DOMContentLoaded", async () => {

  /* ─── MÚSICA ─── */
  const music = document.getElementById("bgmusic");
  const musicBtn = document.getElementById("musicBtn");

  if (!music || !musicBtn) return;

  let musicPlaying = localStorage.getItem("musicPlaying") === "true";
  let musicMuted   = localStorage.getItem("musicMuted") === "true";

  music.volume = 0.4;
  music.muted = musicMuted;

  // ── PLAYLIST (máx. 3 canciones desde Supabase) ──
  let playlist      = [];
  let playlistIndex = 0;

  async function initPlaylist() {
    try {
      const archivos = await sb.listFiles("musica");
      if (!archivos || !archivos.length) return;

      playlist = archivos
        .filter(f => f.name && /\.(mp3|m4a|ogg|wav|aac)$/i.test(f.name))
        .slice(0, 3)
        .map(f => sb.getFileUrl(`musica/${f.name}`));

      // Restaurar índice guardado entre páginas
      const savedIdx = parseInt(localStorage.getItem("musicIndex") || "0");
      playlistIndex  = (savedIdx < playlist.length) ? savedIdx : 0;

      loadTrack(playlistIndex, false, true);
    } catch (e) {
      console.error("Error cargando playlist:", e);
    }
  }

  function loadTrack(idx, autoplay = true, restoreTime = false) {
    if (!playlist.length) return;
    playlistIndex = idx;
    localStorage.setItem("musicIndex", idx);
    // Limpiar tiempo guardado al cambiar de pista para no restaurar el final de la anterior
    if (!restoreTime) localStorage.removeItem("musicTime");
    music.src = playlist[idx];
    music.load();

    if (restoreTime) {
      const savedTime = parseFloat(localStorage.getItem("musicTime") || "0");
      if (savedTime > 0) {
        music.addEventListener("loadedmetadata", () => {
          music.currentTime = Math.min(savedTime, music.duration - 1);
        }, { once: true });
      }
    }

    if (autoplay && musicPlaying) {
      music.muted = musicMuted;
      music.play().catch(() => {});
    }
  }

  // Al terminar una canción → siguiente automáticamente
  music.addEventListener("ended", () => {
    const next = (playlistIndex + 1) % playlist.length;
    loadTrack(next, true, false); // false = no restaurar tiempo anterior
  });

  await initPlaylist();

  // 🔓 desbloqueo chrome
  function enableSound() {
    music.muted = false;
    if (musicPlaying) {
      music.play().catch(() => {});
      updateButton(true);
    }
    document.removeEventListener("click", enableSound);
  }

  document.addEventListener("click", enableSound);

  // botón
  musicBtn.addEventListener("click", async () => {
    try {
      if (!musicPlaying) {
        music.muted = false;
        await music.play();
        musicPlaying = true;
        localStorage.setItem("musicPlaying", "true");
        localStorage.setItem("musicMuted", "false");
        updateButton(true);
      } else {
        music.pause();
        musicPlaying = false;
        localStorage.setItem("musicPlaying", "false");
        updateButton(false);
      }
    } catch (err) {
      console.error(err);
    }
  });

  // guardar tiempo cada segundo
  setInterval(() => {
    if (!music.paused) localStorage.setItem("musicTime", music.currentTime);
  }, 1000);

  window.addEventListener("beforeunload", () => {
    localStorage.setItem("musicTime", music.currentTime);
  });

  function updateButton(isPlaying) {
    if (music.muted || !isPlaying) {
      musicBtn.textContent = "♪";
      musicBtn.classList.remove("playing");
    } else {
      musicBtn.textContent = "♫";
      musicBtn.classList.add("playing");
    }
  }

  updateButton(musicPlaying);


  /* ─── CANVAS LIRIOS ─── */
  const canvas = document.getElementById("lilyCanvas");

  if (canvas) {
    const ctx = canvas.getContext("2d");

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    class Lily {
      constructor() { this.reset(true); }

      reset(init = false) {
        this.x = Math.random() * canvas.width;
        this.y = init ? Math.random() * canvas.height : canvas.height + 60;
        this.size = 18 + Math.random() * 30;
        this.speed = 0.4 + Math.random() * 0.7;
        this.drift = (Math.random() - 0.5) * 0.5;
        this.opacity = 0.2 + Math.random() * 0.5;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotSpeed = (Math.random() - 0.5) * 0.015;
        this.sway = Math.random() * Math.PI * 2;

        const r = Math.random();
        this.color = r < 0.4 ? "#ff4d6d" : r < 0.7 ? "#ff85a1" : "#ffb3c6";
      }

      drawPetal(cx, cy, len, wid, angle) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(wid, -len * 0.3, wid, -len * 0.7, 0, -len);
        ctx.bezierCurveTo(-wid, -len * 0.7, -wid, -len * 0.3, 0, 0);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.opacity;
        ctx.fill();
        ctx.restore();
      }

      draw() {
        for (let i = 0; i < 6; i++) {
          this.drawPetal(this.x, this.y, this.size, this.size * 0.28, this.rotation + i / 6 * Math.PI * 2);
        }
      }

      update() {
        this.y -= this.speed;
        this.sway += 0.018;
        this.x += Math.sin(this.sway) * 0.5 + this.drift;
        this.rotation += this.rotSpeed;
        if (this.y < -80) this.reset();
      }
    }

    const lilies = Array.from({ length: 22 }, () => new Lily());

    (function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      lilies.forEach(l => { l.update(); l.draw(); });
      requestAnimationFrame(animate);
    })();
  }


  /* ─── STORY VIEWER ─── */
  window.openStory = function(src) {
    const img = document.getElementById("storyImg");
    const viewer = document.getElementById("storyViewer");

    if (img && viewer) {
      img.src = src;
      viewer.classList.add("open");
    }
  };

  window.closeStory = function() {
    const viewer = document.getElementById("storyViewer");
    if (viewer) viewer.classList.remove("open");
  };


  /* ─── CONFETI ─── */
  window.launchConfetti = function() {
    const colors = ['#ff4d6d','#ff85a1','#ffb3c6','#ffffff','#ff758c'];

    for (let i = 0; i < 70; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'confetti-particle';

        el.style.cssText = `
          left:${Math.random()*100}vw;
          top:-10px;
          width:${5+Math.random()*8}px;
          height:${5+Math.random()*8}px;
          background:${colors[Math.floor(Math.random()*colors.length)]};
          animation-duration:${2+Math.random()*3}s;
          border-radius:${Math.random()>0.5?'50%':'2px'};
        `;

        document.body.appendChild(el);
        setTimeout(() => el.remove(), 5000);
      }, i * 30);
    }
  };


  /* ─── CARTA ─── */
  window.openLetter = function() {
    const card = document.getElementById("letterCard");

    if (!card) return;

    if (card.style.display === "block") {
      card.style.display = "none";
    } else {
      card.style.display = "block";

      setTimeout(() => {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);

      launchConfetti(); //
    }
  };

});