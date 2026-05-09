// ═══════════════════════════════════════
//  supabase.js — Conexión central
// ═══════════════════════════════════════

const SUPABASE_URL = 'https://xwrtlrwrdgdaruelgxnw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_GVNgzHbueKJG6Fb0fMmm1Q_mZySnIUU';

const sb = {

  // Devuelve todas las filas de la tabla `contenido`
  async getAll() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/contenido?select=*`, {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
    });
    return res.json();
  },

  // Devuelve el `valor` de una fila por su `clave`, o null si no existe
  async get(clave) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/contenido?clave=eq.${clave}&select=valor`, {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` }
    });
    const data = await res.json();
    return data[0]?.valor || null;
  },

  // Actualiza el `valor` de una fila por su `clave`. Devuelve true si fue exitoso
  async set(clave, valor) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/contenido?clave=eq.${clave}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ valor })
    });
    return res.ok;
  },

  // Lista los archivos dentro de una carpeta del bucket `fotos`
  async listFiles(folder) {
    const prefix = folder.endsWith('/') ? folder : `${folder}/`;

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/fotos`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prefix: prefix,
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' }
      })
    });

    if (!res.ok) throw new Error('Error al listar archivos');
    return res.json();
  },

  // Sube un archivo a la carpeta indicada del bucket `fotos`.
  // El nombre final incluye timestamp para evitar colisiones
  async uploadFile(folder, file) {
    const fileName = `${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, '_')}`;
    const filePath = `${folder}/${fileName}`;

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/fotos/${filePath}`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': file.type
      },
      body: file
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Error al subir');
    }

    return res.json();
  },

  // Elimina un archivo del bucket `fotos` por su path
  async deleteFile(path) {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/fotos`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prefixes: [cleanPath] })
    });

    clearCache();
    console.log('[deleteFile]', cleanPath, '→ status:', res.status);
    return res.ok;
  },

  // URL pública estable (sin ?t=) para que el SW pueda reutilizar la misma entrada en Cache Storage offline.
  // Si sustituyes un archivo con el mismo nombre, usa otro nombre o sube de CACHE_VERSION en sw.js.
  getFileUrl(path) {
    const clean = path.startsWith('/') ? path.slice(1) : path;
    return `${SUPABASE_URL}/storage/v1/object/public/fotos/${clean}`;
  }
};

// ── CACHÉ DE CONTENIDO ──────────────────────────────────────────────────────

let _contenidoCache = null;

// Devuelve todos los contenidos como objeto { clave: valor }.
// Cachea el resultado para evitar peticiones repetidas en la misma sesión
const CONTENIDO_LS = 'foriya_contenido';

async function getContenido() {
  if (_contenidoCache) return _contenidoCache;
  try {
    const data = await sb.getAll();
    if (Array.isArray(data) && data.length > 0) {
      _contenidoCache = {};
      data.forEach(row => { _contenidoCache[row.clave] = row.valor; });
      try {
        localStorage.setItem(CONTENIDO_LS, JSON.stringify(_contenidoCache));
      } catch (e) { /* ignore quota */ }
      return _contenidoCache;
    }
  } catch (e) { /* red / SW */ }

  try {
    const raw = localStorage.getItem(CONTENIDO_LS);
    if (raw) {
      _contenidoCache = JSON.parse(raw);
      return _contenidoCache;
    }
  } catch (e) { /* ignore */ }

  _contenidoCache = {};
  return _contenidoCache;
}

// Limpia la caché de contenido para forzar una nueva petición en el próximo getContenido()
function clearCache() {
  _contenidoCache = null;
}
