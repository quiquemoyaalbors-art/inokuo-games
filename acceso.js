/* Inokuo Games · acceso con Supabase.
   Los contenidos (datos.js) no están en la web pública: están en un almacenamiento privado de Supabase
   y solo se descargan después de iniciar sesión. Configuración en supabase-config.js. */
(function () {
'use strict';
const CFG = window.SUPABASE_CONFIG || {};
const URL_ = String(CFG.url || '').replace(/\/+$/, '');
const KEY = CFG.anonKey || '';
const BUCKET = CFG.bucket || 'inokuo';
const OBJETO = CFG.objeto || 'datos.js';
const LS = 'inokuo-games-sesion';
// Se entra con usuario y contraseña. Supabase necesita un correo: el usuario «aroa» se guarda como
// «aroa@usuarios.inokuo.invalid» (dominio reservado que no existe: nunca se envía nada). Con «@» se usa tal cual.
const DOMINIO = 'usuarios.inokuo.invalid';
const aCorreo = (u) => { u = String(u || '').trim().toLowerCase(); return u.includes('@') ? u : u.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.') + '@' + DOMINIO; };
const aUsuario = (e) => String(e || '').replace('@' + DOMINIO, '');
const app = document.getElementById('app');
// idioma: el mismo que usa la app (localStorage). Los textos de esta pantalla vienen de textos-acceso.js.
const IDIOMAS = [['es', 'Español'], ['fr', 'Français'], ['ar', 'العربية'], ['ro', 'Română'], ['pt', 'Português (BR)'], ['en', 'English']];
const LANG = (() => { try { const l = localStorage.getItem('inokuo-games-idioma') || 'es'; return IDIOMAS.some((x) => x[0] === l) ? l : 'es'; } catch (e) { return 'es'; } })();
const TA = (window.TEXTOS_ACCESO || {})[LANG] || {};
const T = (t) => TA[t] || t;
document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
function ponIdioma() {
	const cab = document.querySelector('.cab');
	if (!cab || document.getElementById('idioma')) return;
	const sel = document.createElement('select');
	sel.id = 'idioma'; sel.className = 'idioma'; sel.setAttribute('aria-label', T('Idioma'));
	sel.innerHTML = IDIOMAS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
	sel.value = LANG;
	sel.onchange = () => { try { localStorage.setItem('inokuo-games-idioma', sel.value); } catch (e) {} location.reload(); };
	cab.appendChild(sel);
}
ponIdioma();

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const lee = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } };
const guarda = (s) => { try { s ? localStorage.setItem(LS, JSON.stringify(s)) : localStorage.removeItem(LS); } catch (e) {} };

async function auth(tipo, cuerpo) {
	const r = await fetch(`${URL_}/auth/v1/token?grant_type=${tipo}`, {
		method: 'POST', headers: {apikey: KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(cuerpo),
	});
	const j = await r.json().catch(() => ({}));
	if (!r.ok) throw new Error(j.error_description || j.msg || j.error || 'error');
	return {token: j.access_token, refresh: j.refresh_token, caduca: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email};
}

async function sesionValida() {
	let s = lee();
	if (!s) return null;
	if (Date.now() > s.caduca - 60000) {
		try { s = await auth('refresh_token', {refresh_token: s.refresh}); guarda(s); } catch (e) { guarda(null); return null; }
	}
	return s;
}

function cargaScript(src) {
	return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.body.appendChild(s); });
}

async function entra(s) {
	app.innerHTML = '<div class="acceso"><div class="tarjeta caja-acceso"><p class="cargando">' + T('Cargando contenidos…') + '</p></div></div>';
	const r = await fetch(`${URL_}/storage/v1/object/authenticated/${BUCKET}/${OBJETO}`, {headers: {apikey: KEY, Authorization: 'Bearer ' + s.token}});
	if (r.status === 400 || r.status === 401 || r.status === 403) { guarda(null); return pantalla(T('Tu sesión ha caducado. Vuelve a entrar.')); }
	if (!r.ok) return pantalla(T('No se han podido cargar los contenidos. Inténtalo de nuevo en unos minutos.'));
	const blob = new Blob([await r.text()], {type: 'text/javascript'});
	const u = URL.createObjectURL(blob);
	await cargaScript(u);
	URL.revokeObjectURL(u);
	ponSalir(s);
	await cargaScript('app.js?v=' + (window.APP_V || '1'));
}

function ponSalir(s) {
	const cab = document.querySelector('.cab');
	if (!cab || document.getElementById('salir')) return;
	const b = document.createElement('button');
	b.id = 'salir'; b.className = 'btn sec salir'; b.type = 'button'; b.textContent = T('Salir');
	b.title = s.email ? T('Sesión: ') + aUsuario(s.email) : T('Cerrar sesión');
	b.addEventListener('click', () => {
		fetch(`${URL_}/auth/v1/logout`, {method: 'POST', headers: {apikey: KEY, Authorization: 'Bearer ' + s.token}}).catch(() => {});
		guarda(null); location.hash = '#inicio'; location.reload();
	});
	cab.appendChild(b);
}

function pantalla(aviso) {
	document.getElementById('migas').innerHTML = '';
	app.innerHTML = `<div class="acceso"><form class="tarjeta caja-acceso" id="f-acceso" novalidate>
		<div class="titulo"><h1>Inokuo Games</h1><p>${esc(T('Prácticas y recursos interactivos de INOKUO FORMACIÓN. Entra con el usuario que te ha dado tu centro.'))}</p></div>
		<label for="ac-email">${esc(T('Usuario'))}</label>
		<input id="ac-email" name="email" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
		<label for="ac-clave">${esc(T('Contraseña'))}</label>
		<input id="ac-clave" name="clave" type="password" autocomplete="current-password" required>
		<p class="aviso-acceso" id="ac-aviso" role="alert">${aviso ? esc(aviso) : ''}</p>
		<button class="btn" type="submit" id="ac-entrar">${esc(T('Entrar'))}</button>
	</form></div>`;
	const f = document.getElementById('f-acceso');
	f.addEventListener('submit', async (e) => {
		e.preventDefault();
		const email = aCorreo(f.email.value), clave = f.clave.value;
		const av = document.getElementById('ac-aviso'), bt = document.getElementById('ac-entrar');
		if (!f.email.value.trim() || !clave) { av.textContent = T('Escribe tu usuario y tu contraseña.'); return; }
		bt.disabled = true; bt.textContent = T('Entrando…'); av.textContent = '';
		try { const s = await auth('password', {email, password: clave}); guarda(s); try { sessionStorage.setItem('inokuo-games-recien-entrado', '1'); } catch (e) {} await entra(s); }
		catch (err) { av.textContent = T('Usuario o contraseña incorrectos.'); bt.disabled = false; bt.textContent = T('Entrar'); }
	});
	document.getElementById('ac-email').focus();
}

// Si el navegador devuelve una copia antigua de la página que mostraba el acceso, y ya hay sesión, se entra directamente
window.addEventListener('pageshow', (e) => { if (e.persisted && document.getElementById('f-acceso') && lee()) location.reload(); });

(async () => {
	if (!URL_ || !KEY) { pantalla(T('Falta configurar el acceso (supabase-config.js).')); return; }
	const s = await sesionValida();
	if (s) { try { await entra(s); return; } catch (e) {} }
	pantalla('');
})();
})();
