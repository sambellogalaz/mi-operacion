// SubePro · receptor de propiedades de CorredoresPro
// Las solicitudes van a una base de datos privada (Supabase). Este archivo no contiene secretos:
// la llave pública solo permite ENVIAR una solicitud y subir fotos, nunca leerlas.
const CFG = {
  url: "https://mxbfzhnbyjhmlmkiusql.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14YmZ6aG5ieWpobWxta2l1c3FsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1NjI1NzAsImV4cCI6MjExNDEzODU3MH0._oAgfPhKXIlKuBc6B2ss99gWcMdUkwqYdtBH8I3xS4o",
  bucket: "receptor-fotos",
};

const MARCAS = {
  corredorespro: {
    nombre: "CorredoresPro", clase: "cp", logo: "logo-cp.png",
    sub: "de CorredoresPro · Corretaje de propiedades",
    wa: "56959632072", correo: "corredorespro.ch@gmail.com",
    responsable: "CorredoresPro SpA, RUT 77.491.727-6",
    docs: {
      datos: { t: "Anexo de Protección de Datos Personales", f: "docs/anexo-datos-vendedor.pdf", v: "dic-2026", sha: "7a2e6aaf6de102c66bcdbe9f3ee3e6bc52196dc2264c172855a66deef6fca58a" },
      hoja: { t: "Hoja de Operación (orden de corretaje)", f: "docs/hoja-operacion-vendedor.pdf", v: "dic-2026", sha: "ba1a142a473e0656c6d6c8cd7e8dce6b7d5cb0352bba4536a3bfea7d24e15b32" },
      tyc: { t: "Términos y Condiciones", f: "docs/terminos-vendedor.pdf", v: "dic-2026", sha: "7ee65be21f2657793fedb26c929f9cdb9e526a9f4e5ad9483ef4d070ac8714c4" },
    },
    // Para arriendo y tasación (y venta junto a otros servicios) se usan los documentos generales
    docsGeneral: {
      datos: { t: "Anexo de Protección de Datos Personales", f: "docs/anexo-datos-general.pdf", v: "nov-2026", sha: "6e69f85005051982d98307e45217e3942f26377211d1fc62de2aca8b3b48c111" },
      hoja: { t: "Hoja de Operación (orden de servicio)", f: "docs/hoja-operacion-general.pdf", v: "nov-2026", sha: "840f11659fc0af5042d43cc96ad9c1d3618afc886641a4bced45ac75023fcd42" },
      tyc: { t: "Términos y Condiciones", f: "docs/terminos-general.pdf", v: "nov-2026", sha: "abf0d4f4fdea114a0d17fd042c379b7db6a20a45e55987ae562972100e5260b3" },
    },
  }
};

const SERVICIOS = [
  { id: "venta", ic: "🏷️", t: "Venta", d: "Quiero vender mi propiedad" },
  { id: "arriendo", ic: "🔑", t: "Arriendo", d: "Busco arrendatario" },
  { id: "tasacion", ic: "📐", t: "Tasación", d: "Saber cuánto vale" },
];
const REGIONES = ["Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana de Santiago", "Libertador General Bernardo O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes y Antártica Chilena"];
const TIPOS = ["Casa", "Departamento", "Terreno / sitio", "Parcela", "Local comercial", "Oficina", "Bodega / galpón", "Otro"];
const CARAC = ["Piscina", "Quincho", "Jardín", "Patio", "Terraza", "Logia", "Calefacción", "Aire acondicionado", "Cocina amoblada", "Amoblado", "Ascensor", "Conserjería", "Condominio", "Alarma", "Paneles solares", "Admite mascotas"];
// Qué documentos firma el cliente según los servicios elegidos
function docsActuales() {
  const soloVenta = S.servicios.length === 1 && S.servicios[0] === "venta";
  const d = soloVenta || !M.docsGeneral ? M.docs : M.docsGeneral;
  const cubre = !d.hoja ? [] : soloVenta ? ["venta"] : S.servicios.filter(x => ["venta", "arriendo", "tasacion"].includes(x));
  return { ...d, cubre, pendientes: S.servicios.filter(x => !cubre.includes(x)) };
}
const nombreServ = id => SERVICIOS.find(x => x.id === id).t.toLowerCase();
const lista = a => a.join(", ").replace(/, ([^,]*)$/, " y $1");
const PASOS = ["Servicio", "Tus datos", "Propiedad", "Fotos", "Firma"];
const MAX_FOTOS = 30;

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rutL = v => String(v || "").replace(/[^0-9kK]/g, "").toUpperCase().replace(/^0+/, "");
const fmtRut = v => { const c = rutL(v); return c.length < 2 ? String(v || "") : c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + c.slice(-1); };
const rutOk = v => { const c = rutL(v); if (c.length < 2 || !/^\d+$/.test(c.slice(0, -1))) return false; let s = 0, m = 2; for (let i = c.length - 2; i >= 0; i--) { s += +c[i] * m; m = m === 7 ? 2 : m + 1; } const r = 11 - s % 11; return (r === 11 ? "0" : r === 10 ? "K" : String(r)) === c.slice(-1); };
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

const marcaId = document.body.dataset.marca in MARCAS ? document.body.dataset.marca : "corredorespro";
const M = MARCAS[marcaId];
const BORRADOR = "receptor-borrador-" + marcaId;

// Estado del formulario (se guarda como borrador en el teléfono, sin fotos ni firma)
let S = { id: uuid(), paso: 0, servicios: [], calidad: "Único propietario", tipo: "", carac: [], exclusividad: "", firmarAhora: "si" };
try { const b = JSON.parse(localStorage.getItem(BORRADOR) || "null"); if (b && b.id) S = { ...S, ...b }; } catch { }
S.servicios = (S.servicios || []).filter(x => x !== "administracion");
let fotos = []; // {file, url}
let firmaVacia = true;

function guardarBorrador() { try { localStorage.setItem(BORRADOR, JSON.stringify(S)); } catch { } }

document.body.classList.add(M.clase);
$("#logo").src = M.logo;
$("#marca").textContent = "SubePro";
$("#marcasub").textContent = M.sub;
document.title = "SubePro · " + M.nombre;

const vista = $("#vista"), btnSig = $("#sig"), btnAtr = $("#atr"), errEl = $("#err");

function campo(id, label, attrs = "", hint = "") {
  return `<label for="${id}">${label}</label><input id="${id}" name="${id}" value="${esc(S[id] ?? "")}" ${attrs}>${hint ? `<p class="hint">${hint}</p>` : ""}`;
}

function pintar() {
  errEl.textContent = "";
  $("#prog").innerHTML = PASOS.map((_, i) => `<i class="${i <= S.paso ? "on" : ""}"></i>`).join("");
  btnAtr.hidden = S.paso === 0;
  btnSig.textContent = S.paso === PASOS.length - 1 ? "Enviar" : "Continuar";
  const p = [pServicio, pDatos, pPropiedad, pFotos, pFirma][S.paso];
  vista.innerHTML = `<p class="kicker">${S.paso + 1} de ${PASOS.length} · ${PASOS[S.paso]}</p>` + p();
  enlazar();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

function pServicio() {
  return `<h1>Cuéntanos qué necesitas</h1>
  <p class="sub">Carga tu propiedad en unos minutos. Puedes elegir más de una opción.</p>
  <div class="opts">${SERVICIOS.map(s => `<label class="opt"><input type="checkbox" name="servicios" value="${s.id}" ${S.servicios.includes(s.id) ? "checked" : ""}><span class="ic">${s.ic}</span><b>${s.t}</b><span>${s.d}</span></label>`).join("")}</div>
  <p class="hint" style="margin-top:20px">Tus datos se guardan en forma privada. Solo ${esc(M.nombre)} puede verlos.</p>`;
}

function pDatos() {
  return `<h1>Tus datos</h1><p class="sub">Para contactarte y preparar los documentos.</p>
  ${campo("nombre", "Nombre completo", 'autocomplete="name" required maxlength="150"')}
  ${campo("rut", "RUT", 'inputmode="text" autocomplete="off" placeholder="12.345.678-9" required maxlength="12"')}
  <div class="row">
   <div>${campo("telefono", "Teléfono", 'type="tel" autocomplete="tel" placeholder="+56 9 1234 5678" required maxlength="30"')}</div>
   <div>${campo("correo", "Correo", 'type="email" autocomplete="email" required maxlength="200"')}</div>
  </div>
  ${campo("domicilio", "Tu domicilio <small>(opcional, si es distinto de la propiedad)</small>", 'autocomplete="street-address" maxlength="300"')}
  <label for="calidad">Eres…</label>
  <select id="calidad">${["Único propietario", "Copropietario", "Heredero", "Representante del propietario"].map(o => `<option ${S.calidad === o ? "selected" : ""}>${o}</option>`).join("")}</select>`;
}

function pPropiedad() {
  const v = S.servicios.includes("venta"), a = S.servicios.includes("arriendo");
  return `<h1>La propiedad</h1><p class="sub">Mientras más detalle, mejor la publicamos.</p>
  <label for="tipo">Tipo de propiedad</label>
  <select id="tipo"><option value="">Elige…</option>${TIPOS.map(t => `<option ${S.tipo === t ? "selected" : ""}>${t}</option>`).join("")}</select>
  ${campo("direccion", "Dirección", 'autocomplete="street-address" placeholder="Calle, número, depto" required maxlength="200"')}
  <label for="region">Región</label>
  <select id="region"><option value="">Elige…</option>${REGIONES.map(r => `<option ${S.region === r ? "selected" : ""}>${r}</option>`).join("")}</select>
  <div class="row">
   <div>${campo("comuna", "Comuna", 'required maxlength="80"')}</div>
   <div>${campo("rol", "Rol <small>(opcional)</small>", 'maxlength="40" placeholder="123-45"')}</div>
  </div>
  <div class="row3">
   <div>${campo("dormitorios", "Dormitorios", 'type="number" min="0" max="50" inputmode="numeric"')}</div>
   <div>${campo("banos", "Baños", 'type="number" min="0" max="50" inputmode="numeric"')}</div>
   <div>${campo("estacionamientos", "Estacionam.", 'type="number" min="0" max="50" inputmode="numeric"')}</div>
   <div>${campo("m2c", "m² construidos", 'type="number" min="0" inputmode="decimal"')}</div>
   <div>${campo("m2t", "m² terreno", 'type="number" min="0" inputmode="decimal"')}</div>
   <div>${campo("anio", "Año constr.", 'type="number" min="1800" max="2030" inputmode="numeric"')}</div>
  </div>
  <h2>Características</h2>
  <div class="chips">${CARAC.map(c => `<label class="chip"><input type="checkbox" name="carac" value="${c}" ${S.carac.includes(c) ? "checked" : ""}>${c}</label>`).join("")}</div>
  <h2>Valores</h2>
  ${v ? campo("precio", "Precio de venta esperado", 'inputmode="text" placeholder="Ej: 3.500 UF o $120.000.000" maxlength="60"') : ""}
  ${a ? campo("arriendo", "Arriendo mensual esperado", 'inputmode="text" placeholder="Ej: $450.000" maxlength="60"') : ""}
  ${campo("gastos", "Gastos comunes <small>(si tiene)</small>", 'inputmode="text" placeholder="Ej: $60.000" maxlength="60"')}
  ${campo("deudas", "Hipoteca, deudas o embargos <small>(opcional)</small>", 'maxlength="200" placeholder="Ej: hipoteca con Banco Estado"')}
  <label for="descripcion">Descripción <small>(lo que la hace especial, estado, remodelaciones)</small></label>
  <textarea id="descripcion" maxlength="3000">${esc(S.descripcion || "")}</textarea>
  ${campo("visitas", "¿Cuándo se puede visitar? <small>(opcional)</small>", 'maxlength="200" placeholder="Ej: sábados en la mañana"')}`;
}

function pFotos() {
  return `<h1>Fotos de la propiedad</h1>
  <p class="sub">Sube hasta ${MAX_FOTOS} fotos: fachada, living, cocina, dormitorios, baños y patio. Con luz de día se ven mejor.</p>
  <label class="subir">Agregar fotos<input id="fotosIn" type="file" accept="image/*" multiple></label>
  <p class="hint" id="fcount">${fotos.length} de ${MAX_FOTOS} fotos</p>
  <div class="fotos" id="fgrid">${fotos.map((f, i) => `<div><img src="${f.url}" alt="Foto ${i + 1}"><button type="button" data-q="${i}" aria-label="Quitar foto ${i + 1}">×</button></div>`).join("")}</div>
  <p class="hint">Si ahora no las tienes a mano, puedes continuar y enviarlas después por WhatsApp.</p>`;
}

function docLink(d) {
  return d.f ? `<a class="doc" href="${d.f}" target="_blank" rel="noopener"><span><b>${esc(d.t)}</b><small>PDF · versión ${esc(d.v)}</small></span><span class="v">Leer</span></a>` : "";
}

function pFirma() {
  const excl = S.servicios.includes("venta") || S.servicios.includes("arriendo");
  const d = docsActuales();
  const textoEntry = !d.datos.f ? `<div class="legal" tabindex="0"><p><b>Autorización de tratamiento de datos personales.</b> Autorizo a ${esc(M.responsable)} a tratar los datos que entrego en este formulario (identificación, contacto, datos y fotos de la propiedad) con el fin de evaluar, publicar y gestionar el servicio que solicito, y para contactarme por teléfono, WhatsApp o correo sobre esa gestión, según la Ley N° 19.628, modificada por la Ley N° 21.719.</p><p>No se publicarán mi nombre, RUT ni datos de contacto sin mi autorización. Los datos no se venden ni ceden a terceros con otros fines. Se comparten solo con quienes intervienen en la operación (interesados, bancos, notarías, tasadores, portales con datos de la propiedad) y con proveedores tecnológicos que actúan por encargo.</p><p>Puedo ejercer mis derechos de acceso, rectificación, supresión, oposición, portabilidad y bloqueo, y revocar esta autorización en cualquier momento, escribiendo a ${esc(M.nombre)}.</p></div>` : "";
  return `<h1>Documentos y firma</h1>
  <p class="sub">Revisa los documentos y firma con el dedo o el mouse. Tu firma electrónica queda registrada con fecha y hora.</p>
  <h2>Protección de tus datos</h2>
  ${docLink(d.datos)}${textoEntry}
  <label class="check"><input type="checkbox" id="acDatos" ${S.acDatos ? "checked" : ""}><span>Leí y acepto ${d.datos.f ? "el <b>" + esc(d.datos.t) + "</b>" : "la autorización de tratamiento de datos"}.</span></label>
  <label class="check"><input type="checkbox" id="acOfertas" ${S.acOfertas ? "checked" : ""}><span>Opcional: quiero recibir ofertas de propiedades, créditos u otros servicios.</span></label>
  ${excl ? `<h2>¿Con exclusividad?</h2>
  <div class="opts">
   <label class="opt"><input type="radio" name="excl" value="con" ${S.exclusividad === "con" ? "checked" : ""}><b>Con exclusividad</b><span>Solo ${esc(M.nombre)} ofrece tu propiedad. Más inversión en difusión.</span></label>
   <label class="opt"><input type="radio" name="excl" value="sin" ${S.exclusividad === "sin" ? "checked" : ""}><b>Sin exclusividad</b><span>Puedes ofrecerla también con otros corredores.</span></label>
  </div>
  <label class="check"><input type="radio" name="excl" value="conversar" ${S.exclusividad === "conversar" ? "checked" : ""}><span>Prefiero conversarlo antes de decidir.</span></label>` : ""}
  ${d.cubre.length ? `<h2>Contrato de ${esc(lista(d.cubre.map(nombreServ)))}</h2>
  ${docLink(d.hoja)}${docLink(d.tyc)}
  <label class="check"><input type="radio" name="firmarAhora" value="si" ${S.firmarAhora === "si" ? "checked" : ""}><span><b>Firmar ahora en línea</b> la Hoja de Operación y los Términos y Condiciones. Los montos y el plazo se completan con tu corredor y te llegan por correo.</span></label>
  <label class="check"><input type="radio" name="firmarAhora" value="no" ${S.firmarAhora === "no" ? "checked" : ""}><span>Prefiero que me envíen los contratos por correo para revisarlos antes de firmar.</span></label>` : ""}
  ${d.pendientes.length ? `<div class="box">Te enviaremos por correo el contrato de ${esc(lista(d.pendientes.map(nombreServ)))} para que lo firmes en línea.</div>` : ""}
  <h2>Tu firma</h2>
  <div class="firma"><canvas id="firma" aria-label="Recuadro para firmar"></canvas><div class="lin"></div><div class="ph" id="firmaPh">Firma aquí</div></div>
  <button type="button" class="link" id="borrarFirma">Borrar firma</button>
  <p class="hint">Al enviar, firmo electrónicamente como <b>${esc(S.nombre || "")}</b>, RUT <b>${esc(fmtRut(S.rut))}</b>, y declaro que los datos entregados son verdaderos.</p>`;
}

function enlazar() {
  vista.querySelectorAll("input,select,textarea").forEach(el => {
    if (["fotosIn"].includes(el.id)) return;
    el.addEventListener("change", leer);
    el.addEventListener("input", leer);
  });
  const rut = $("#rut");
  if (rut) rut.addEventListener("blur", () => { if (rutL(rut.value)) { rut.value = fmtRut(rut.value); leer(); } });
  const fi = $("#fotosIn");
  if (fi) fi.addEventListener("change", async () => {
    const nuevos = [...fi.files].filter(f => /^image\//.test(f.type));
    for (const f of nuevos) { if (fotos.length >= MAX_FOTOS) break; fotos.push({ file: f, url: URL.createObjectURL(f) }); }
    fi.value = ""; pintar();
  });
  vista.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.q; URL.revokeObjectURL(fotos[i].url); fotos.splice(i, 1); pintar(); }));
  if ($("#firma")) iniciarFirma();
}

function leer() {
  if (errEl.textContent) { errEl.textContent = ""; vista.querySelectorAll(".bad").forEach(e => e.classList.remove("bad")); }
  vista.querySelectorAll("input[id],select[id],textarea[id]").forEach(el => {
    if (el.type === "checkbox") return;
    if (el.id !== "fotosIn") S[el.id] = el.value;
  });
  if ($('[name="servicios"]')) S.servicios = [...vista.querySelectorAll('[name="servicios"]:checked')].map(e => e.value);
  if ($('[name="carac"]')) S.carac = [...vista.querySelectorAll('[name="carac"]:checked')].map(e => e.value);
  const ex = vista.querySelector('[name="excl"]:checked'); if (ex) S.exclusividad = ex.value;
  const fa = vista.querySelector('[name="firmarAhora"]:checked'); if (fa) S.firmarAhora = fa.value;
  if ($("#acDatos")) S.acDatos = $("#acDatos").checked;
  if ($("#acOfertas")) S.acOfertas = $("#acOfertas").checked;
  guardarBorrador();
}

// --- Firma ---
let ctx, dibujando = false, ultimo = null;
function iniciarFirma() {
  const c = $("#firma"), r = c.getBoundingClientRect(), dpr = Math.max(1, window.devicePixelRatio || 1);
  c.width = r.width * dpr; c.height = r.height * dpr;
  ctx = c.getContext("2d"); ctx.scale(dpr, dpr);
  ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#14181f";
  firmaVacia = true;
  const pos = e => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  c.addEventListener("pointerdown", e => { dibujando = true; ultimo = pos(e); c.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(ultimo.x, ultimo.y, 1.2, 0, 7); ctx.fill(); marcar(); });
  c.addEventListener("pointermove", e => { if (!dibujando) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(ultimo.x, ultimo.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ultimo = p; });
  const fin = () => { dibujando = false; };
  c.addEventListener("pointerup", fin); c.addEventListener("pointercancel", fin);
  $("#borrarFirma").addEventListener("click", () => { ctx.clearRect(0, 0, c.width, c.height); firmaVacia = true; $("#firmaPh").hidden = false; });
  function marcar() { firmaVacia = false; $("#firmaPh").hidden = true; }
}
function firmaPng() {
  const c = $("#firma"), o = document.createElement("canvas");
  o.width = 480; o.height = Math.round(480 * c.height / c.width);
  const x = o.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0, o.width, o.height);
  return o.toDataURL("image/png");
}

// --- Validación por paso ---
function validar() {
  leer();
  const fallo = (m, id) => { errEl.textContent = m; if (!id) errEl.scrollIntoView({ block: "center", behavior: "smooth" }); if (id && $("#" + id)) { $("#" + id).classList.add("bad"); $("#" + id).focus(); } return false; };
  if (S.paso === 0 && !S.servicios.length) return fallo("Elige al menos una opción.");
  if (S.paso === 1) {
    if ((S.nombre || "").trim().length < 3) return fallo("Escribe tu nombre completo.", "nombre");
    if (!rutOk(S.rut)) return fallo("Revisa el RUT: el dígito verificador no coincide.", "rut");
    if ((S.telefono || "").replace(/\D/g, "").length < 8) return fallo("Escribe un teléfono válido.", "telefono");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.correo || "")) return fallo("Escribe un correo válido.", "correo");
  }
  if (S.paso === 2) {
    if (!S.tipo) return fallo("Elige el tipo de propiedad.", "tipo");
    if ((S.direccion || "").trim().length < 4) return fallo("Escribe la dirección de la propiedad.", "direccion");
    if (!S.region) return fallo("Elige la región.", "region");
    if ((S.comuna || "").trim().length < 2) return fallo("Escribe la comuna.", "comuna");
  }
  if (S.paso === 4) {
    if (!S.acDatos) return fallo("Para continuar debes aceptar el tratamiento de tus datos.");
    if ((S.servicios.includes("venta") || S.servicios.includes("arriendo")) && !S.exclusividad) return fallo("Indica si quieres exclusividad.");
    if (firmaVacia) return fallo("Falta tu firma en el recuadro.");
  }
  return true;
}

btnSig.addEventListener("click", async () => {
  if (!validar()) return;
  if (S.paso < PASOS.length - 1) { S.paso++; guardarBorrador(); pintar(); return; }
  await enviar();
});
btnAtr.addEventListener("click", () => { leer(); if (S.paso > 0) { S.paso--; guardarBorrador(); pintar(); } });

// --- Envío ---
async function achicar(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
  } catch { return file.size < 6e6 ? file : null; }
}

async function api(path, opts = {}) {
  const r = await fetch(CFG.url + path, { ...opts, headers: { apikey: CFG.key, Authorization: "Bearer " + CFG.key, ...(opts.headers || {}) } });
  if (!r.ok) { let m = ""; try { const j = await r.json(); m = j.message || j.error || ""; } catch { } throw new Error(m || ("Error " + r.status)); }
  return r;
}

async function enviar() {
  btnSig.disabled = btnAtr.disabled = true;
  const firma = firmaPng();
  try {
    const rutas = [];
    for (let i = 0; i < fotos.length; i++) {
      btnSig.textContent = `Subiendo fotos ${i + 1}/${fotos.length}…`;
      const blob = await achicar(fotos[i].file); if (!blob) continue;
      const ruta = `${S.id}/${String(i + 1).padStart(2, "0")}-${Date.now().toString(36)}.jpg`;
      await api(`/storage/v1/object/${CFG.bucket}/${ruta}`, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "false" }, body: blob });
      rutas.push(ruta);
    }
    btnSig.textContent = "Enviando…";
    const v = S.servicios.includes("venta"), d = docsActuales();
    const aceptados = [{ doc: "datos", titulo: d.datos.t, version: d.datos.v, sha256: d.datos.sha || null }];
    if (d.cubre.length && S.firmarAhora === "si") ["hoja", "tyc"].forEach(k => aceptados.push({ doc: k, titulo: d[k].t, version: d[k].v, sha256: d[k].sha }));
    const ahora = new Date().toISOString();
    const payload = {
      id: S.id, marca: marcaId, servicios: S.servicios,
      nombre: S.nombre.trim(), rut: fmtRut(S.rut), correo: S.correo.trim(), telefono: S.telefono.trim(), domicilio: S.domicilio || "",
      propiedad: {
        tipo: S.tipo, direccion: S.direccion, region: S.region || "", comuna: S.comuna, rol: S.rol || "", dormitorios: S.dormitorios || "", banos: S.banos || "",
        estacionamientos: S.estacionamientos || "", m2_construidos: S.m2c || "", m2_terreno: S.m2t || "", anio: S.anio || "",
        caracteristicas: S.carac, precio_venta: v ? (S.precio || "") : "", arriendo: S.arriendo || "", gastos_comunes: S.gastos || "",
        deudas: S.deudas || "", descripcion: S.descripcion || "", visitas: S.visitas || "", calidad: S.calidad,
      },
      fotos: rutas,
      documentos: {
        aceptados, exclusividad: S.exclusividad || null,
        firmar_ahora: d.cubre.length ? S.firmarAhora === "si" : null,
        firma_cubre: S.firmarAhora === "si" ? d.cubre : [],
        enviar_por_correo: S.firmarAhora === "si" ? d.pendientes : S.servicios,
      },
      firma: { nombre: S.nombre.trim(), rut: fmtRut(S.rut), fecha: ahora, imagen: firma, zona: Intl.DateTimeFormat().resolvedOptions().timeZone || "" },
      acepta_datos: true, acepta_ofertas: !!S.acOfertas, user_agent: navigator.userAgent,
    };
    await api("/rest/v1/rpc/receptor_enviar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p: payload }) });
    localStorage.removeItem(BORRADOR);
    listo(payload);
  } catch (e) {
    errEl.textContent = "No pudimos enviar: " + (e.message || e) + ". Revisa tu conexión e intenta otra vez.";
    btnSig.textContent = "Reintentar";
  } finally { btnSig.disabled = btnAtr.disabled = false; }
}

function listo(p) {
  errEl.textContent = "";
  const folio = p.id.slice(0, 8).toUpperCase();
  const serv = p.servicios.map(s => SERVICIOS.find(x => x.id === s).t).join(", ");
  const txt = `Hola ${M.nombre}, acabo de cargar mi propiedad (${p.propiedad.tipo}, ${p.propiedad.direccion}, ${p.propiedad.comuna}). Servicio: ${serv}. Folio ${folio}. Soy ${p.nombre}.`;
  $("#prog").innerHTML = PASOS.map(() => `<i class="on"></i>`).join("");
  $(".nav").hidden = true;
  vista.innerHTML = `<div class="ok"><div class="big"></div><h1>¡Recibimos tu propiedad!</h1>
   <p class="sub" style="margin:0">Número de solicitud</p><div class="folio">${folio}</div>
   <p>Te contactaremos dentro de 1 día hábil al ${esc(p.telefono)}. ${p.documentos.enviar_por_correo.length ? "Los contratos que faltan te llegarán a <b>" + esc(p.correo) + "</b> para firmarlos en línea." : ""}</p></div>
   <ul class="resumen" style="margin-top:16px">
    <li><span>Servicio</span><b>${esc(serv)}</b></li>
    <li><span>Propiedad</span><b>${esc(p.propiedad.tipo)} · ${esc(p.propiedad.comuna)}</b></li>
    <li><span>Fotos</span><b>${p.fotos.length}</b></li>
    ${p.documentos.exclusividad ? `<li><span>Exclusividad</span><b>${{ con: "Con exclusividad", sin: "Sin exclusividad", conversar: "Por conversar" }[p.documentos.exclusividad]}</b></li>` : ""}
    <li><span>Documentos firmados</span><b>${p.documentos.aceptados.length}</b></li>
   </ul>
   ${M.wa ? `<a class="wa" href="https://wa.me/${M.wa}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : ""}
   <button class="btn sec" style="width:100%;margin-top:12px" onclick="location.reload()">Cargar otra propiedad</button>`;
}

// --- App instalable ---
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
let promptInstalar = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); promptInstalar = e; $("#instalar").style.display = "block"; });
$("#instalar").addEventListener("click", async () => { if (!promptInstalar) return; promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $("#instalar").style.display = "none"; });

pintar();
