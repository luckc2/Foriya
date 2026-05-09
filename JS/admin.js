let animSeleccionada = 'lirio';

// Aviso offline en música
window.addEventListener('online',  () => { const w = document.getElementById('offlineWarnMusic'); if(w) w.style.display='none'; });
window.addEventListener('offline', () => { const w = document.getElementById('offlineWarnMusic'); if(w) w.style.display='block'; });
if (!navigator.onLine) { const w = document.getElementById('offlineWarnMusic'); if(w) w.style.display='block'; }

async function checkPass() {
  const input = document.getElementById('passInput').value;
  const error = document.getElementById('loginError');
  try {
    const pass = await sb.get('admin_pass');
    if (input === pass) {
      document.getElementById('loginScreen').style.display = 'none';
      document.getElementById('adminPanel').style.display  = 'block';
      cargarTodo();
    } else { error.style.display='block'; setTimeout(()=>error.style.display='none',2000); }
  } catch(e) {
      error.style.display='block';
      setTimeout(() => error.style.display='none', 2000);
  }
}

async function cargarTodo() {
  try {
    const c = await getContenido();
    Object.keys(c).forEach(clave => { const el=document.getElementById(clave); if(el) el.value=c[clave]; });
    if(c.app_color1) document.getElementById('color1').value=c.app_color1;
    if(c.app_color2) document.getElementById('color2').value=c.app_color2;
    updatePreview();
    if(c.color_aura){ document.getElementById('color_aura').value=c.color_aura; updateAuraPreview(); }
    if(c.app_animacion){ animSeleccionada=c.app_animacion; document.querySelectorAll('.anim-option').forEach(el=>el.classList.toggle('selected',el.dataset.anim===animSeleccionada)); }
    if(c.tipo_contador){ document.getElementById('tipo_contador').value=c.tipo_contador; toggleContadorUI(); }
    if(c.cumple_mes) document.getElementById('cumple_mes').value=c.cumple_mes;
    try {
      const archivosEsp=await sb.listFiles('especial');
      const archivoEsp=archivosEsp&&archivosEsp.find(f=>f.name&&/\.(png|jpg|jpeg|webp)$/i.test(f.name));
      if(archivoEsp){
        const pathEsp=archivoEsp.name.startsWith('especial/')?archivoEsp.name:`especial/${archivoEsp.name}`;
        const url=sb.getFileUrl(pathEsp);
        mostrarPreviewEspecial(url);
        const ai=document.getElementById('auraPreviewImg'); if(ai){ai.src=url;ai.style.display='block';}
      }
    } catch(_){}
    if(c.fondo_final) mostrarPreviewFondo(sb.getFileUrl(`fondo/${c.fondo_final}`));
    await cargarFotosAdmin();
    await cargarVideosAdmin();
    await cargarListaMusica();
  } catch(e){ showToast('Error cargando configuración ⚠️'); }
}

function toggleContadorUI() {
  const tipo=document.getElementById('tipo_contador').value;
  document.getElementById('camposCumple').style.display  =tipo==='cumple'  ?'block':'none';
  document.getElementById('camposRelacion').style.display=tipo==='relacion'?'block':'none';
}
toggleContadorUI();

function updatePreview() {
  const c1=document.getElementById('color1').value, c2=document.getElementById('color2').value;
  document.getElementById('colorPreview').style.background=`linear-gradient(135deg,${c1},${c2})`;
}
updatePreview();

function updateAuraPreview() {
  const color=document.getElementById('color_aura').value;
  document.getElementById('auraColorPreview').style.background=color;
  const ai=document.getElementById('auraPreviewImg');
  if(ai&&ai.src&&!ai.src.endsWith('/')) ai.style.filter=`drop-shadow(0 0 16px ${color}) drop-shadow(0 0 6px ${color}88)`;
}

function selectAnim(el) {
  document.querySelectorAll('.anim-option').forEach(o=>o.classList.remove('selected'));
  el.classList.add('selected'); animSeleccionada=el.dataset.anim;
}

async function guardarApariencia() {
  await sb.set('app_color1',document.getElementById('color1').value);
  await sb.set('app_color2',document.getElementById('color2').value);
  await sb.set('app_animacion',animSeleccionada);
  clearCache(); showToast('Apariencia guardada ✅');
}

async function guardarSeccion(claves) {
  try {
    for(const clave of claves){ const el=document.getElementById(clave); if(el) await sb.set(clave,el.value); }
    clearCache(); showToast('Guardado correctamente ✅');
  } catch(e){ showToast('Error guardando ⚠️'); }
}

async function guardarSeccionContador() {
  const tipo=document.getElementById('tipo_contador').value;
  await sb.set('tipo_contador',tipo);
  if(tipo==='cumple'){
    await sb.set('final_nombre',          document.getElementById('final_nombre').value);
    await sb.set('final_label_contador',  document.getElementById('final_label_contador').value);
    await sb.set('cumple_overlay_titulo', document.getElementById('cumple_overlay_titulo').value);
    await sb.set('cumple_overlay_msg',    document.getElementById('cumple_overlay_msg').value);
    await sb.set('cumple_dia',            document.getElementById('cumple_dia').value);
    await sb.set('cumple_mes',            document.getElementById('cumple_mes').value);
    await sb.set('final_frase1',          document.getElementById('final_frase1').value);
    await sb.set('final_frase2',          document.getElementById('final_frase2').value);
    await sb.set('final_frase3',          document.getElementById('final_frase3').value);
    await sb.set('final_frase4',          document.getElementById('final_frase4').value);
    await sb.set('final_frase5',          document.getElementById('final_frase5').value);
  }
  if(tipo==='relacion'){
    await sb.set('final_nombre',         document.getElementById('rel_nombre').value);
    await sb.set('final_label_contador', document.getElementById('rel_label_contador').value);
    await sb.set('fecha_relacion',       document.getElementById('fecha_relacion').value);
    await sb.set('rel_frase1',           document.getElementById('rel_frase1').value);
    await sb.set('rel_frase2',           document.getElementById('rel_frase2').value);
    await sb.set('rel_frase3',           document.getElementById('rel_frase3').value);
    await sb.set('rel_frase4',           document.getElementById('rel_frase4').value);
    await sb.set('rel_frase5',           document.getElementById('rel_frase5').value);
  }
  clearCache(); showToast('Contador guardado ✅');
}

async function subirImagenEspecial(input) {
  const file=input.files[0]; if(!file) return; showToast('Subiendo imagen...');
  try {
    const prev=await sb.listFiles('especial'); for(const f of prev||[]) await sb.deleteFile(`especial/${f.name}`);
    await sb.uploadFile('especial',file);
    const archivos=await sb.listFiles('especial');
    const archivoReal=archivos&&archivos.find(f=>f.name&&/\.(png|jpg|jpeg|webp)$/i.test(f.name));
    const nombreReal=archivoReal?archivoReal.name:file.name;
    await sb.set('img_especial',nombreReal); clearCache();
    const url=sb.getFileUrl(`especial/${nombreReal}`); mostrarPreviewEspecial(url);
    const ai=document.getElementById('auraPreviewImg'); if(ai){ai.src=url;updateAuraPreview();}
    input.value=''; showToast('Imagen subida ✅');
  } catch(e){ showToast('Error subiendo imagen ⚠️'); }
}
function mostrarPreviewEspecial(url){ const w=document.getElementById('especialPreviewWrap'),i=document.getElementById('especialPreviewImg'); if(w&&i){i.src=url;w.style.display='block';} }
async function eliminarImagenEspecial() {
  if(!confirm('¿Eliminar la imagen especial?')) return;
  try { const prev=await sb.listFiles('especial'); for(const f of prev||[]) await sb.deleteFile(`especial/${f.name}`); await sb.set('img_especial',''); clearCache(); document.getElementById('especialPreviewWrap').style.display='none'; const ai=document.getElementById('auraPreviewImg'); if(ai) ai.src=''; showToast('Imagen eliminada ✅'); } catch(e){ showToast('Error al eliminar ⚠️'); }
}

function mostrarPreviewFondo(url){ const w=document.getElementById('fondoPreviewWrap'),i=document.getElementById('fondoPreviewImg'); if(w&&i){i.src=url;w.style.display='block';} }

async function cargarFotosAdmin() {
  try {
    const carrusel=await sb.listFiles('carrusel'), polaroid=await sb.listFiles('polaroid');
    const render=(files,carpeta)=>(files||[]).filter(f=>f.name&&/\.(jpg|jpeg|png|webp|gif)$/i.test(f.name)).map(f=>{const path=`${carpeta}/${f.name}`,url=sb.getFileUrl(path);return`<div class="media-item"><img src="${url}"><button class="del" onclick="eliminarMedia('${path}','foto')">×</button></div>`;}).join('');
    const cc=document.getElementById('fotosCarrusel'), cp=document.getElementById('fotosPolaroid');
    cc.innerHTML=render(carrusel,'carrusel')||`<p style="text-align:center;color:rgba(255,255,255,0.4);font-size:0.8rem;grid-column:1/-1;padding:20px;">No hay fotos en carrusel</p>`;
    cp.innerHTML=render(polaroid,'polaroid')||`<p style="text-align:center;color:rgba(255,255,255,0.4);font-size:0.8rem;grid-column:1/-1;padding:20px;">No hay fotos polaroid</p>`;
  } catch(e){}
}

async function subirFotos(input, carpeta, max) {
  const files=Array.from(input.files); if(!files.length) return;
  const actuales=await sb.listFiles(carpeta);
  const cant=(actuales||[]).filter(f=>f.name&&/\.(jpg|jpeg|png|webp|gif)$/i.test(f.name)).length;
  const disp=max-cant;
  if(disp<=0){showToast(`Límite de ${max} fotos alcanzado ❌`);input.value='';return;}
  const aSubir=files.slice(0,disp);
  showToast('Subiendo fotos...');
  for(const file of aSubir) await sb.uploadFile(carpeta,file);
  input.value=''; await cargarFotosAdmin(); showToast('Fotos subidas ✅');
}

async function cargarVideosAdmin() {
  const grid=document.getElementById('videosAdmin');
  try {
    const archivos=await sb.listFiles('videos');
    const videos=(archivos||[]).filter(f=>f.name&&/\.(mp4|mov|webm)$/i.test(f.name)).slice(0,5);
    grid.innerHTML=videos.map(f=>{const url=sb.getFileUrl(`videos/${f.name}`);return`<div class="media-item"><video src="${url}" preload="metadata"></video><button class="del" onclick="eliminarMedia('videos/${f.name}','video')">×</button></div>`;}).join('')||'<p style="color:rgba(255,255,255,0.4);font-size:0.8rem;grid-column:1/-1;text-align:center;padding:20px;">No hay videos</p>';
  } catch(e){}
}

async function subirVideos(input) {
  const files=Array.from(input.files);
  const actuales=await sb.listFiles('videos');
  const cant=(actuales||[]).filter(f=>f.name&&/\.(mp4|mov|webm)$/i.test(f.name)).length;
  if(cant>=5){showToast('Límite de 5 videos alcanzado ❌');input.value='';return;}
  const aSubir=files.slice(0,5-cant);
  showToast('Subiendo videos...');
  for(const file of aSubir) await sb.uploadFile('videos',file);
  input.value=''; await cargarVideosAdmin(); showToast('Videos subidos ✅');
}

async function eliminarMedia(path,tipo) {
  if(!confirm(`¿Eliminar este ${tipo}?`)) return;
  const ok=await sb.deleteFile(path); if(!ok){showToast('Error al eliminar ⚠️');return;}
  await new Promise(r=>setTimeout(r,600));
  if(tipo==='foto') await cargarFotosAdmin(); else await cargarVideosAdmin();
  showToast(`${tipo} eliminado ✅`);
}

/* ── MÚSICA ── */
async function cargarListaMusica() {
  const list = document.getElementById('musicList');
  const label = document.getElementById('musicUploadLabel');
  const uploadArea = document.getElementById('musicUploadArea');
  if (!list) return;

  try {
    const archivos = await sb.listFiles('musica');
    const canciones = (archivos || []).filter(f => f.name && /\.(mp3|ogg|wav|m4a|aac)$/i.test(f.name)).slice(0, 3);
    const slots = 3 - canciones.length;

    if (canciones.length === 0) {
      list.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:0.8rem;">No hay canciones subidas aún.</p>';
    } else {
      list.innerHTML = canciones.map((f, i) => {
        const url = sb.getFileUrl(`musica/${f.name}`);
        const nombre = f.name.replace(/^\d+-/, '').replace(/_/g, ' ');
        return `<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:10px 14px;">
          <span style="font-size:1.2rem">🎵</span>
          <div style="flex:1;min-width:0;">
            <p style="font-size:0.82rem;color:white;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${nombre}</p>
            <p style="font-size:0.7rem;color:rgba(255,255,255,0.35);">Canción ${i+1}</p>
          </div>
          <audio controls style="height:32px;max-width:120px;" src="${url}"></audio>
          <button onclick="eliminarCancion('${f.name}')" style="background:rgba(255,60,60,0.2);border:1px solid rgba(255,60,60,0.4);color:#ff6b8a;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:0.75rem;white-space:nowrap;">🗑 Borrar</button>
        </div>`;
      }).join('');
    }

    // Actualizar label del botón subir
    if (label) label.textContent = slots > 0 ? `Subir canción (quedan ${slots} slot${slots>1?'s':''})` : 'Límite alcanzado (3/3)';
    if (uploadArea) uploadArea.style.opacity = slots > 0 ? '1' : '0.4';
    if (uploadArea) uploadArea.style.pointerEvents = slots > 0 ? 'auto' : 'none';

  } catch(e) {
    list.innerHTML = '<p style="color:#ff6b8a;font-size:0.8rem;">Error al cargar canciones.</p>';
  }
}

async function eliminarCancion(nombre) {
  if (!navigator.onLine) { showToast('Sin conexión ⚠️'); return; }
  showToast('Eliminando...');
  try {
    await sb.deleteFile(`musica/${nombre}`);
    clearCache();
    await cargarListaMusica();
    showToast('Canción eliminada ✅');
  } catch(e) {
    showToast('Error al eliminar ⚠️');
  }
}

async function subirMusica(input) {
  if (!navigator.onLine) { showToast('Sin conexión — no se puede subir ⚠️'); input.value=''; return; }
  const file = input.files[0];
  if (!file) return;

  // Verificar límite de 3
  try {
    const existentes = await sb.listFiles('musica');
    const canciones = (existentes || []).filter(f => f.name && /\.(mp3|ogg|wav|m4a|aac)$/i.test(f.name));
    if (canciones.length >= 3) {
      showToast('Límite de 3 canciones alcanzado. Borra una primero ⚠️');
      input.value = '';
      return;
    }
  } catch(e) {}

  showToast('Subiendo canción...');
  try {
    await sb.uploadFile('musica', file);
    input.value = '';
    clearCache();
    await cargarListaMusica();
    showToast('Canción subida ✅');
  } catch(e) {
    showToast('Error subiendo canción ⚠️');
  }
}

async function cambiarPass() {
  const nueva=document.getElementById('nueva_pass').value, conf=document.getElementById('confirma_pass').value;
  if(!nueva){showToast('Escribe una contraseña ⚠️');return;}
  if(nueva!==conf){showToast('Las contraseñas no coinciden ⚠️');return;}
  await sb.set('admin_pass',nueva); clearCache();
  document.getElementById('nueva_pass').value=''; document.getElementById('confirma_pass').value='';
  showToast('Contraseña cambiada ✅');
}

function showToast(msg) {
  const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2800);
}

document.getElementById('passInput').addEventListener('keydown',e=>{if(e.key==='Enter')checkPass();});
