/* INOKUO FORMACIÓN · Recursos interactivos (prácticas «¿Qué falla?», recursos didácticos y actividades).
   Sin dependencias. Los contenidos están en datos.js (window.DATOS). Si se abre dentro de Moodle como SCORM 1.2,
   registra el tiempo de sesión, el estado y la puntuación (ver objeto SCORM al final). */
(function () {
'use strict';
const D = window.DATOS;
const app = document.getElementById('app');
const migas = document.getElementById('migas');
const modal = document.getElementById('modal');
let limpiar = [];
let enJuego = false; // true dentro de una práctica, recurso o actividad (la pantalla «Gira el móvil» solo sale ahí)   // funciones a ejecutar al cambiar de pantalla (temporizadores, listeners)
const CURSO_FIJO = (document.documentElement.dataset.curso || '').trim(); // en el paquete SCORM, un solo curso

// ---------- idiomas ----------
// La app se escribe en castellano. En otro idioma, cada texto que aparece en pantalla (también los rótulos de los dibujos)
// se cambia por su traducción de DATOS.i18n: {claves: [textos en castellano], fr: [...], ar: [...], ...} en el mismo orden.
// Los textos con números se buscan como plantilla: «Tienes 3 de 9 bien» → «Tienes {0} de {1} bien».
const IDIOMAS = [['es', 'Español'], ['fr', 'Français'], ['ar', 'العربية'], ['ro', 'Română'], ['pt', 'Português (BR)'], ['en', 'English']];
const LANG = (() => { try { const l = localStorage.getItem('inokuo-games-idioma') || 'es'; return IDIOMAS.some((x) => x[0] === l) ? l : 'es'; } catch (e) { return 'es'; } })();
const norma = (t) => String(t).replace(/\s+/g, ' ').trim();
const I18N = (() => {
	const t = D.i18n;
	if (LANG === 'es' || !t || !t[LANG]) return null;
	const m = new Map();
	t.claves.forEach((k, i) => { const v = t[LANG][i]; if (v) m.set(norma(k), v); });
	return m;
})();
function tr(s) {
	if (!I18N || !s) return s;
	const n = norma(s);
	if (!n || !/\p{L}/u.test(n)) return s;
	let v = I18N.get(n);
	if (v === undefined) {
		const nums = [];
		const k = n.replace(/\d+(?:[.,:/]\d+)*/g, (x) => { nums.push(x); return '{' + (nums.length - 1) + '}'; });
		if (nums.length) { const w = I18N.get(k); if (w !== undefined) v = w.replace(/\{(\d+)\}/g, (_, i) => nums[+i] ?? ''); }
	}
	if (v === undefined && /[.:]$/.test(n)) { const w = I18N.get(n.slice(0, -1)); if (w !== undefined) v = w + n.slice(-1); }
	// prefijos que pone la app delante de un texto de contenido: «3. », «✓ », «✗ », «. », «· »
	if (v === undefined) { const m = n.match(/^(\d+\.\s|[✓✗]\s|[.·]\s)(.+)$/); if (m) { const w = tr(m[2]); if (w !== m[2]) v = m[1] + w.trim(); } }
	if (v === undefined) return s;
	return s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
}
// en árabe, «9 h» o «45 min» se aíslan de izquierda a derecha; si no, el navegador los enseña al revés («h 9»)
const aisla = (t) => LANG !== 'ar' || /\u2066/.test(t) ? t : t.replace(/\d+(?:[.,:]\d+)*\s?(?:h|min|km|kg|cm|mm|m|°C|%)(?![A-Za-z])(?:\s\d+\s?min)?/g, '\u2066$&\u2069');
const puesto = new WeakMap();
function trNodo(n) {
	if (puesto.get(n) === n.data) return;
	const p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
	const v = aisla(tr(n.data));
	if (v !== n.data) {
		// rótulo dentro de un dibujo: si la traducción es más larga que el original, se comprime para que no se salga del cartel
		const svgTxt = p && p.namespaceURI === 'http://www.w3.org/2000/svg' && p.getComputedTextLength ? p : null;
		let w0 = 0; try { w0 = svgTxt ? svgTxt.getComputedTextLength() : 0; } catch (e) {}
		n.data = v;
		if (w0 > 0) { let w1 = 0; try { w1 = svgTxt.getComputedTextLength(); } catch (e) {} if (w1 > w0 * 1.1) { svgTxt.setAttribute('textLength', (w0 * 1.1).toFixed(1)); svgTxt.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } }
	}
	puesto.set(n, n.data);
}
function traduce(raiz) {
	if (raiz.nodeType === 3) return trNodo(raiz);
	const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
	for (let n = w.nextNode(); n; n = w.nextNode()) trNodo(n);
	(raiz.matches && raiz.matches('[title],[aria-label],[placeholder],[alt]') ? [raiz] : []).concat(Array.from(raiz.querySelectorAll ? raiz.querySelectorAll('[title],[aria-label],[placeholder],[alt]') : [])).forEach((e) =>
		['title', 'aria-label', 'placeholder', 'alt'].forEach((a) => { const x = e.getAttribute(a); if (x) { const v = tr(x); if (v !== x) e.setAttribute(a, v); } }));
}
document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
if (I18N) {
	new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData') trNodo(m.target); else m.addedNodes.forEach(traduce); }))
		.observe(document.body, {childList: true, subtree: true, characterData: true});
	traduce(document.body);
	document.title = tr(document.title);
	// textos que pone la hoja de estilos (content)
	document.documentElement.style.setProperty('--t-suelta', JSON.stringify(tr('Suelta aquí un paso')));
	document.documentElement.style.setProperty('--t-resuelta', JSON.stringify('✓ ' + tr('Resuelta')));
}
// selector de idioma en la cabecera (el acceso lo pone antes de entrar; aquí se reutiliza o se crea)
(() => {
	let sel = document.getElementById('idioma');
	if (!sel) {
		sel = document.createElement('select');
		sel.id = 'idioma'; sel.className = 'idioma'; sel.setAttribute('aria-label', 'Idioma');
		sel.innerHTML = IDIOMAS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
		(document.querySelector('.cab') || document.body).appendChild(sel);
		sel.onchange = () => { try { localStorage.setItem('inokuo-games-idioma', sel.value); } catch (e) {} location.reload(); };
	}
	sel.value = LANG;
})();

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const baraja = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toma = (a, n) => baraja(a).slice(0, n);
const icoT = (k, cls = '') => D.iconosT[k] ? `<span class="ico ${cls}">${D.iconosT[k]}</span>` : '';
const icoP = (k, cls = '') => D.iconosP[k] ? `<span class="ico ico-c ${cls}">${D.iconosP[k]}</span>` : '';
const LETRAS = 'ABCDEFGHIJ';
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sinSaltos = (t) => String(t || '').replace(/\n/g, ' ');
const may = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nombre = (t) => may(sinSaltos(t).replace(/^(Práctica|Actividad):\s*/, '').replace(/^clasifica\.\s*/i, '').replace(/^¿qué harías tú\?\s*/i, ''));

function titulo(t, sub) { return `<div class="titulo"><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`; }
function abrirModal(html, botones = [['Seguir', null]]) {
	modal.innerHTML = `<div class="caja-modal" role="dialog" aria-modal="true">${html}<div class="barra">${botones.map((b, i) => `<button class="btn ${i ? 'sec' : ''}" data-i="${i}">${esc(b[0])}</button>`).join('')}</div></div>`;
	modal.hidden = false;
	$$('button', modal).forEach((b) => b.onclick = () => { modal.hidden = true; const f = botones[+b.dataset.i][1]; if (f) f(); });
	$('button', modal).focus();
}
function pantallaFinal(opts) {
	// opts: {grande, txt, extra, otra(), volver}
	app.innerHTML = `<div class="tarjeta final">${opts.grande ? `<div class="grande">${opts.grande}</div>` : ''}<div class="txt">${opts.txt || ''}</div>${opts.extra || ''}
		<div class="barra" style="justify-content:center"><button class="btn" id="otra">Volver a empezar</button><a class="btn sec" href="${opts.volver}">Volver al curso</a></div></div>`;
	$('#otra').onclick = opts.otra;
	SCORM.puntua(opts.id, opts.pct);
}

// ---------- arrastrar o tocar-y-tocar ----------
// el: elemento arrastrable · onSoltar(destino) recibe el elemento [data-soltar] bajo el puntero · onToque() si no se arrastra
function arrastrable(el, onSoltar, onToque) {
	el.addEventListener('pointerdown', (ev) => {
		if (ev.button !== 0) return;
		const x0 = ev.clientX, y0 = ev.clientY;
		let fant = null, sobre = null;
		const mover = (e) => {
			if (!fant && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
				const r = el.getBoundingClientRect();
				fant = el.cloneNode(true); fant.classList.add('fantasma'); fant.style.width = r.width + 'px';
				document.body.appendChild(fant); el.style.opacity = '.35';
			}
			if (fant) {
				fant.style.left = e.clientX - 30 + 'px'; fant.style.top = e.clientY - 20 + 'px';
				const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-soltar]');
				if (t !== sobre) { sobre?.classList.remove('soltar-sobre'); sobre = t; sobre?.classList.add('soltar-sobre'); }
			}
		};
		const fin = (e) => {
			document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', fin);
			if (fant) { fant.remove(); el.style.opacity = ''; sobre?.classList.remove('soltar-sobre'); if (sobre) onSoltar(sobre); }
			else onToque && onToque();
		};
		document.addEventListener('pointermove', mover); document.addEventListener('pointerup', fin);
	});
	el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToque && onToque(); } });
	el.tabIndex = 0;
}

// ---------- rutas ----------
const CURSOS = {
	bat: {id: 'bat', corto: 'Bienestar animal en el transporte', nombre: 'Bienestar animal en el transporte de animales vivos', chip: 'BAT'},
	porcino: {id: 'porcino', corto: 'Personal de porcino · RD 306/2020', nombre: 'Curso para el personal que trabaja con ganado porcino', chip: 'Real Decreto 306/2020'},
};
const RECURSOS_BAT = {
	general: ['memory', 'unir', 'cajas'],
	especifico: ['apto', 'planifica', 'inspecciona', 'ordena'],
};
function poneMigas(trozos) {
	migas.innerHTML = trozos.map(([t, h], i) => (h && i < trozos.length - 1 ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join('<span class="sep">›</span>');
}
function ruta() {
	limpiar.forEach((f) => f()); limpiar = [];
	modal.hidden = true;
	let h = location.hash.replace(/^#\/?/, '').replace(/^inicio$/, '').split(/[-/]/).filter(Boolean);
	if (h.length > 3) h = [h[0], h[1], h.slice(2).join('-')];
	if (CURSO_FIJO && !h.length) h = [CURSO_FIJO];
	const [c, tipo, id] = h;
	// aviso «Gira el móvil» solo en los juegos que necesitan la pantalla ancha: todas las prácticas «¿Qué falla?»,
	// el memory, unir con flechas e inspecciona el vehículo. El resto (¿apto?, planifica, ordenar, clasificar,
	// ¿qué harías tú?) se juega bien en vertical.
	const CON_GIRO = ['memory', 'unir', 'inspecciona'];
	enJuego = !!(c && CURSOS[c] && (tipo === 'p' || (tipo === 'r' && CON_GIRO.includes(id))));
	if (typeof GIRO !== 'undefined' && GIRO.pinta) GIRO.pinta();
	window.scrollTo(0, 0);
	const inicio = CURSO_FIJO ? [] : [['Inicio', '#inicio']];
	if (!c || !CURSOS[c]) { poneMigas([['Inicio', '#inicio']]); return vistaInicio(); }
	const cur = CURSOS[c];
	const mc = [...inicio, [cur.corto, '#' + c]];
	if (!tipo) { poneMigas(mc); return vistaCurso(cur); }
	const volver = '#' + c;
	if (tipo === 'p') {
		const p = D.practicas[c].find((x) => x.id === id);
		if (!p) return (location.hash = volver);
		poneMigas([...mc, ['Práctica', null]]);
		SCORM.visto(c + '-' + id);
		return vistaPractica(p, volver, c + '-' + id);
	}
	if (tipo === 'r' && D.recursos[id]) {
		poneMigas([...mc, [D.recursos[id].titulo, null]]);
		SCORM.visto('bat-' + id);
		return ({memory: vMemory, unir: vUnir, cajas: vCajas, apto: vApto, planifica: vPlanifica, inspecciona: vInspecciona, ordena: vOrdenaBat})[id](D.recursos[id], volver, 'bat-' + id);
	}
	if (tipo === 'a') {
		const a = D.actividades.find((x) => x.id === id);
		if (!a) return (location.hash = volver);
		poneMigas([...mc, [nombre(a.titulo), null]]);
		SCORM.visto('porcino-' + id);
		const f = id.startsWith('ordena') ? vOrdenaPorcino : id.startsWith('clasifica') ? vClasificaPorcino : vHarias;
		return f(a, volver, 'porcino-' + id);
	}
	location.hash = volver;
}
window.addEventListener('hashchange', ruta);

// ---------- inicio y curso ----------
function vistaInicio() {
	app.innerHTML = titulo('Recursos interactivos', 'Elige el curso al que quieres entrar. Dentro encontrarás las prácticas y los recursos didácticos para practicar lo aprendido en los vídeos.') +
	`<div class="cursos">
		<a class="tarjeta curso ficha" href="#bat"><span class="grado">${CURSOS.bat.chip}</span><div class="nombre">${CURSOS.bat.nombre}</div>
			<div class="icos">${icoT('camion')}${icoT('vacas')}${icoT('caballo')}${icoT('perro')}</div>
			<div class="det">${D.practicas.bat.length} prácticas «¿Qué falla?» · 7 recursos didácticos</div><span class="btn entrar">Entrar al curso</span></a>
		<a class="tarjeta curso ficha" href="#porcino"><span class="grado">${CURSOS.porcino.chip}</span><div class="nombre">${CURSOS.porcino.nombre}</div>
			<div class="icos">${icoT('cerdo')}${icoT('cerdaLechones')}${icoT('nave')}${icoT('fonendo')}</div>
			<div class="det">${D.practicas.porcino.length} prácticas «¿Qué falla?» · ${D.actividades.length} actividades</div><span class="btn entrar">Entrar al curso</span></a>
	</div>`;
}
function fichaPractica(c, p, etiqueta) {
	return `<a class="tarjeta ficha" href="#${c}-p-${p.id}"><div class="mini">${p.mal}</div><div class="cuerpo"><div><div class="tipo">${esc(etiqueta)}</div><div class="nombre">${esc(nombre(p.titulo))}</div></div></div></a>`;
}
function vistaCurso(cur) {
	const c = cur.id;
	let h = titulo(cur.nombre, 'Las prácticas se resuelven sobre el dibujo: busca las deficiencias y descubre cómo sería la situación correcta. Los recursos didácticos te ayudan a repasar el temario.');
	h += `<h2 class="seccion">Prácticas: ¿qué falla? <span class="cuenta">${D.practicas[c].length}</span></h2><div class="rejilla">`;
	h += D.practicas[c].map((p, i) => fichaPractica(c, p, c === 'bat' ? p.modulo : 'Práctica ' + (i + 1))).join('') + '</div>';
	if (c === 'bat') {
		h += `<h2 class="seccion">Recursos didácticos <span class="cuenta">7</span></h2>`;
		for (const [m, lista] of Object.entries(RECURSOS_BAT)) {
			h += `<h3 class="sub">Módulo ${m === 'general' ? 'general' : 'específico'}</h3><div class="rejilla">`;
			h += lista.map((k) => { const r = D.recursos[k]; return `<a class="tarjeta ficha" href="#bat-r-${k}"><div class="cuerpo">${icoT(r.icono)}<div><div class="tipo">Recurso didáctico</div><div class="nombre">${esc(r.titulo)}</div></div></div></a>`; }).join('') + '</div>';
		}
	} else {
		h += `<h2 class="seccion">Actividades <span class="cuenta">${D.actividades.length}</span></h2><div class="rejilla">`;
		h += D.actividades.map((a) => {
			const ic = a.introIcono || (a.elementos && a.elementos[0].icono) || 'cerdo';
			const tipo = a.id.startsWith('ordena') ? 'Ordena' : a.id.startsWith('clasifica') ? 'Clasifica' : '¿Qué harías tú?';
			return `<a class="tarjeta ficha" href="#porcino-a-${a.id}"><div class="cuerpo">${icoP(ic)}<div><div class="tipo">${tipo}</div><div class="nombre">${esc(nombre(a.titulo))}</div></div></div></a>`;
		}).join('') + '</div>';
	}
	app.innerHTML = h;
}

// ================= PRÁCTICA «¿QUÉ FALLA?» =================
function vistaPractica(p, volver, sid) {
	const N = p.items.length;
	const S = {modo: 'mal', hallado: new Set(), mostrado: new Set(), sel: -1, nuevo: -1, t0: Date.now(), pistas: 0, fallos: 0, fin: false};
	const RED = '#D2302C', VERDE = '#046342';
	app.innerHTML = titulo(p.titulo, p.intro) + `
	<div class="barra">
		<span class="marcador">Encontradas <b id="cuenta">0</b> / ${N}</span>
		<span class="marcador" title="Tiempo">⏱ <b id="reloj">0:00</b></span>
		<span class="esp"></span>
		<button class="btn sec peq" id="pista">Pista</button>
		<button class="btn sec peq" id="todas">Ver todas</button>
		<button class="btn sec peq" id="reini">Reiniciar</button>
		<div class="conmutador" id="conm"><button data-m="mal" class="on mal">Con deficiencias</button><button data-m="bien" disabled>Corregida</button></div>
	</div>
	<div class="prac">
		<div><div class="escenario" id="esc"><div class="dibujo" id="dib">${p.mal}</div><svg class="capa" id="capa" viewBox="0 0 1600 900"></svg></div>
			<div id="aviso"></div></div>
		<div class="tarjeta panel"><h3 id="ptit">Deficiencias</h3><ul class="lista-def" id="lista"></ul><div id="expl"></div></div>
	</div>`;
	const reloj = setInterval(() => { if (!S.fin) $('#reloj').textContent = mmss((Date.now() - S.t0) / 1000); }, 500);
	limpiar.push(() => clearInterval(reloj));
	const esc_ = $('#esc'), capa = $('#capa');

	function chapa(it, i, color, check) {
		const a = (it.a * Math.PI) / 180;
		const bx = it.x + it.rx * Math.cos(a), by = it.y + it.ry * Math.sin(a);
		return `<g transform="translate(${bx} ${by})"><g class="chapa" data-i="${i}" ${i === S.nuevo ? '' : 'style="animation:none"'}><circle r="34" fill="${color}" stroke="#fff" stroke-width="5"/>` +
			(check ? `<path d="M-14,1 l9,9 l18,-20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` :
				`<text y="12" text-anchor="middle" fill="#fff" font-family="Montserrat, Arial" font-weight="800" font-size="34">${i + 1}</text>`) + '</g></g>';
	}
	function pintaCapa() {
		let s = '';
		p.items.forEach((it, i) => {
			const ver = S.modo === 'bien' || S.hallado.has(i) || S.mostrado.has(i);
			if (!ver) return;
			const color = S.modo === 'bien' ? VERDE : RED;
			const L = Math.PI * (3 * (it.rx + it.ry) - Math.sqrt((3 * it.rx + it.ry) * (it.rx + 3 * it.ry)));
			const anim = i === S.nuevo ? `class="elipse" style="--l:${L};stroke-dasharray:${L}"` : 'class="elipse" style="animation:none"';
			s += `<ellipse ${anim} cx="${it.x}" cy="${it.y}" rx="${it.rx}" ry="${it.ry}" stroke="${color}" ${i === S.sel ? 'stroke-width="12"' : ''}/>`;
		});
		p.items.forEach((it, i) => {
			const ver = S.modo === 'bien' || S.hallado.has(i) || S.mostrado.has(i);
			if (ver) s += chapa(it, i, S.modo === 'bien' ? VERDE : RED, S.modo === 'bien');
		});
		capa.innerHTML = s; S.nuevo = -1;
	}
	function pintaPanel() {
		const total = S.hallado.size + S.mostrado.size;
		$('#cuenta').textContent = S.hallado.size;
		$('#ptit').textContent = S.modo === 'bien' ? 'Así sería correcto' : 'Deficiencias';
		$('#lista').innerHTML = p.items.map((it, i) => {
			const ver = S.modo === 'bien' || S.hallado.has(i) || S.mostrado.has(i);
			const cls = S.modo === 'bien' ? 'ok' : ver ? 'hecho' : '';
			return `<li class="${cls} ${i === S.sel ? 'activo' : ''}" data-i="${i}"><span class="num">${ver ? (S.modo === 'bien' ? '✓' : i + 1) : '?'}</span><span class="${ver ? '' : 'pend'}">${ver ? esc(S.modo === 'bien' ? it.bien : it.mal) : 'Por encontrar'}</span></li>`;
		}).join('');
		$$('#lista li').forEach((li) => li.onclick = () => { const i = +li.dataset.i; if (S.modo === 'bien' || S.hallado.has(i) || S.mostrado.has(i)) selecciona(i); });
		const it = p.items[S.sel];
		$('#expl').innerHTML = it ? `<div class="explica ${S.modo}"><div class="et">${S.modo === 'bien' ? '✓' : (S.sel + 1) + '.'} ${esc(S.modo === 'bien' ? it.bien : it.mal)}</div><div>${esc(S.modo === 'bien' ? it.vbien : it.vmal)}</div>${it.ref ? `<div class="ref">${esc(it.ref)}</div>` : ''}</div>` :
			`<p class="nota">${S.modo === 'bien' ? 'Pulsa en cada marca verde para ver qué se ha corregido.' : 'Pulsa sobre el dibujo donde veas una deficiencia.'}</p>`;
		const conm = $$('#conm button');
		conm[1].disabled = total < N;
		conm.forEach((b) => b.classList.toggle('on', b.dataset.m === S.modo));
		$('#pista').disabled = $('#todas').disabled = total >= N || S.modo === 'bien';
		if (total >= N && S.modo === 'mal' && !S.fin) {
			S.fin = true;
			const seg = Math.round((Date.now() - S.t0) / 1000);
			const msg = S.mostrado.size ? `<span>Has encontrado ${S.hallado.size} de ${N} deficiencias.</span>` : `<span>¡Muy bien! Has encontrado las ${N} deficiencias en ${mmss(seg)}.</span>${S.pistas ? ` <span>Pistas usadas: ${S.pistas}.</span>` : ''}`;
			$('#aviso').innerHTML = `<div class="aviso"><span style="flex:1">${msg} <span>Ahora mira cómo sería si se corrigieran.</span></span><button class="btn ama" id="verbien">Ver la situación correcta</button></div>`;
			$('#verbien').onclick = () => cambia('bien');
			SCORM.puntua(sid, Math.round((100 * S.hallado.size) / N));
		}
	}
	function selecciona(i) { S.sel = i; pintaCapa(); pintaPanel(); }
	function cambia(m) {
		S.modo = m; S.sel = -1;
		const dib = $('#dib'); dib.innerHTML = m === 'bien' ? p.bien : p.mal; dib.classList.remove('cambio'); void dib.offsetWidth; dib.classList.add('cambio');
		pintaCapa(); pintaPanel();
		$('#aviso').innerHTML = m === 'bien' ? `<div class="aviso">${esc(p.final)}</div>` : (S.fin ? `<div class="aviso"><span style="flex:1">Puedes volver a la versión correcta cuando quieras.</span><button class="btn ama" id="verbien">Ver la situación correcta</button></div>` : '');
		const vb = $('#verbien'); if (vb) vb.onclick = () => cambia('bien');
	}
	$$('#conm button').forEach((b) => b.onclick = () => !b.disabled && cambia(b.dataset.m));
	esc_.addEventListener('click', (e) => {
		const ch = e.target.closest('.chapa'); if (ch) return selecciona(+ch.dataset.i);
		const r = esc_.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * 1600, y = ((e.clientY - r.top) / r.height) * 900;
		const dist = (it) => ((x - it.x) / it.rx) ** 2 + ((y - it.y) / it.ry) ** 2;
		let mejor = -1, md = 1.15;
		p.items.forEach((it, i) => { const visto = S.modo === 'bien' || S.hallado.has(i) || S.mostrado.has(i); const d = dist(it) * (visto ? 1.3 : 1); if (d < md) { md = d; mejor = i; } });
		if (mejor >= 0) {
			if (S.modo === 'mal' && !S.hallado.has(mejor) && !S.mostrado.has(mejor)) { S.hallado.add(mejor); S.nuevo = mejor; }
			return selecciona(mejor);
		}
		if (S.modo === 'bien' || S.fin) return;
		S.fallos++;
		const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
		g.setAttribute('transform', `translate(${x} ${y})`);
		g.innerHTML = `<g class="fallo"><circle r="30" fill="#FFF1E8" stroke="#C2410C" stroke-width="5"/><path d="M-11,-11 L11,11 M11,-11 L-11,11" stroke="#C2410C" stroke-width="6" stroke-linecap="round"/><text y="62" text-anchor="middle" font-family="Montserrat, Arial" font-weight="800" font-size="30" fill="#C2410C" stroke="#fff" stroke-width="7" paint-order="stroke">Aquí no hay deficiencia</text></g>`;
		capa.appendChild(g); setTimeout(() => g.remove(), 1150);
	});
	$('#pista').onclick = () => {
		const pend = p.items.map((_, i) => i).filter((i) => !S.hallado.has(i) && !S.mostrado.has(i));
		if (!pend.length) return;
		S.pistas++;
		const it = p.items[pend[Math.floor(Math.random() * pend.length)]];
		const g = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
		Object.entries({cx: it.x, cy: it.y, rx: it.rx * 1.15, ry: it.ry * 1.15, class: 'pista'}).forEach(([k, v]) => g.setAttribute(k, v));
		capa.appendChild(g); setTimeout(() => g.remove(), 2400);
	};
	$('#todas').onclick = () => abrirModal('<h3>¿Ver todas las deficiencias?</h3><p>Se marcarán las que aún no has encontrado.</p>', [['Sí, verlas', () => { p.items.forEach((_, i) => { if (!S.hallado.has(i)) S.mostrado.add(i); }); S.sel = -1; pintaCapa(); pintaPanel(); }], ['Seguir buscando', null]]);
	$('#reini').onclick = () => vistaPractica(p, volver, sid);
	pintaCapa(); pintaPanel();
}

// ================= MEMORY =================
function vMemory(r, volver, sid) {
	const pares = [...r.libertades.map((x) => ({...x, lib: true})), ...toma(r.conceptos, 3)];
	const cartas = baraja(pares.flatMap((pp, i) => [{par: i, tipo: 'c'}, {par: i, tipo: 'e'}]));
	// fallo: las dos cartas se quedan boca arriba 4,5 s para leerlas (o hasta tocar otra carta)
	const S = {vistas: [], res: new Set(), intentos: 0, bloq: false, fallo: null};
	app.innerHTML = titulo(r.titulo, r.consigna) + `<div class="barra"><span class="marcador">Parejas <b id="pares">0</b> / 8</span><span class="marcador">Intentos <b id="int">0</b></span></div><div id="memo-aviso" class="memo-aviso" aria-live="polite"></div>
		<div class="memory">${cartas.map((c, k) => {
			const pp = pares[c.par];
			const frente = c.tipo === 'c' ? `<div class="cara frente concepto">${pp.icono ? icoT(pp.icono) : ''}<span>${esc(pp.c)}</span></div>` : `<div class="cara frente"><span>${esc(pp.e)}</span></div>`;
			return `<button class="carta" data-k="${k}" aria-label="Carta ${k + 1}"><div class="gira"><div class="cara dorso"><img src="img/logo.png" alt=""></div>${frente}</div></button>`;
		}).join('')}</div>`;
	const els = $$('.carta');
	const aviso = $('#memo-aviso');
	function tapaFallo() {
		clearTimeout(S.tFallo);
		if (!S.fallo) return;
		S.fallo.forEach((x) => els[x].classList.remove('vista', 'no-pareja'));
		S.fallo = null; S.vistas = []; aviso.textContent = '';
	}
	els.forEach((el) => el.onclick = () => {
		const k = +el.dataset.k;
		if (S.fallo) { const eraDelFallo = S.fallo.includes(k); tapaFallo(); if (eraDelFallo) return; }
		if (S.bloq || S.res.has(cartas[k].par) || S.vistas.includes(k)) return;
		el.classList.add('vista'); S.vistas.push(k);
		if (S.vistas.length < 2) return;
		S.intentos++; $('#int').textContent = S.intentos;
		const [a, b] = S.vistas;
		if (cartas[a].par === cartas[b].par) {
			const pp = pares[cartas[a].par];
			S.res.add(cartas[a].par); S.vistas = [];
			[a, b].forEach((x) => els[x].classList.add('resuelta'));
			$('#pares').textContent = S.res.size;
			const fin = () => { if (S.res.size === 8) final(); };
			setTimeout(() => abrirModal(`<h3>${esc(pp.c)}</h3><p>${esc(pp.dato)}</p><p class="nota">${esc(pp.tema)}</p>`, [['Seguir', fin]]), 500);
		} else {
			// no son pareja: se quedan a la vista; se tapan al tocar otra carta
			S.fallo = [a, b];
			[a, b].forEach((x) => els[x].classList.add('no-pareja'));
			aviso.textContent = 'No son pareja.';
			S.tFallo = setTimeout(tapaFallo, 4500); // tiempo para leerlas; tocar otra carta las tapa antes
		}
	});
	function final() {
		pantallaFinal({id: sid, pct: Math.max(0, Math.round(100 - (S.intentos - 8) * 4)), grande: '8 / 8', txt: `<span>Has encontrado todas las parejas.</span> <span>Intentos: <b>${S.intentos}</b></span><br>Las cinco libertades son la base del bienestar animal: alimento y agua, confort, salud, ausencia de miedo y comportamiento natural.`, otra: () => vMemory(r, volver, sid), volver});
	}
}

// ================= UNIR CON FLECHAS =================
function vUnir(r, volver, sid) {
	const ext = r.bolsa.filter((x) => x.s === 'extensiva'), int = r.bolsa.filter((x) => x.s === 'intensiva');
	const items = baraja([...toma(ext, 5), ...toma(int, 5)]);
	const S = {asig: {}, sel: -1, estado: {}, primera: null};
	app.innerHTML = titulo(r.titulo, r.consigna) + `
		<div class="barra"><span class="marcador">Unidas <b id="n">0</b> / 10</span><span class="esp"></span><button class="btn sec peq" id="borrar">Borrar flechas</button><button class="btn" id="comp" disabled>Comprobar</button></div>
		<div class="unir" id="unir"><div class="izq">${items.map((it, i) => `<div class="pieza" data-i="${i}">${esc(it.t)}</div>`).join('')}</div><div class="medio"></div>
		<div class="der">${r.destinos.map((d) => `<div class="tarjeta destino" data-soltar data-d="${d.id}">${icoT(d.icono)}<div class="n">${esc(d.texto)}</div><div class="c"><span data-c="${d.id}">0</span> flechas</div></div>`).join('')}</div>
		<svg class="flechas" id="fl"></svg></div><div id="msg"></div>`;
	const pzs = $$('.izq .pieza');
	const asigna = (i, d) => { S.asig[i] = d; delete S.estado[i]; S.sel = -1; pinta(); };
	pzs.forEach((el) => {
		const i = +el.dataset.i;
		arrastrable(el, (t) => asigna(i, t.dataset.d), () => { if (S.asig[i] && S.estado[i] !== 'ko' && S.estado[i] !== undefined) return; S.sel = S.sel === i ? -1 : i; pinta(); });
	});
	$$('.destino').forEach((d) => d.onclick = () => { if (S.sel >= 0) asigna(S.sel, d.dataset.d); });
	$('#borrar').onclick = () => { S.asig = {}; S.estado = {}; S.sel = -1; pinta(); };
	$('#comp').onclick = () => {
		let ok = 0;
		items.forEach((it, i) => { S.estado[i] = it.s === S.asig[i] ? 'ok' : 'ko'; if (S.estado[i] === 'ok') ok++; });
		if (S.primera === null) S.primera = ok;
		pinta();
		if (ok === 10) setTimeout(final, 900);
		else $('#msg').innerHTML = `<div class="aviso ama">Tienes ${ok} de 10 bien. Revisa las flechas en naranja y vuelve a comprobar.</div>`;
	};
	function pinta() {
		pzs.forEach((el, i) => {
			el.classList.toggle('sel', S.sel === i);
			el.classList.toggle('ok', S.estado[i] === 'ok'); el.classList.toggle('ko', S.estado[i] === 'ko');
			el.innerHTML = (S.estado[i] === 'ok' ? '<span class="marca">✓</span>' : S.estado[i] === 'ko' ? '<span class="marca">✗ Revisa esta flecha ·</span>' : '') + esc(items[i].t);
		});
		$('#n').textContent = Object.keys(S.asig).length;
		r.destinos.forEach((d) => { $(`[data-c="${d.id}"]`).textContent = Object.values(S.asig).filter((x) => x === d.id).length; });
		$$('.destino').forEach((d) => d.classList.toggle('activo', S.sel >= 0));
		$('#comp').disabled = Object.keys(S.asig).length < 10;
		flechas();
	}
	function flechas() {
		const cont = $('#unir'); if (!cont) return;
		const rc = cont.getBoundingClientRect();
		let s = '<defs>' + ['#3BAA4A', '#046342', '#C2410C'].map((c, k) => `<marker id="pt${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="${c}"/></marker>`).join('') + '</defs>';
		Object.entries(S.asig).forEach(([i, d]) => {
			const a = pzs[i].getBoundingClientRect(), b = $(`.destino[data-d="${d}"]`).getBoundingClientRect();
			const x1 = a.right - rc.left + 8, y1 = a.top + a.height / 2 - rc.top, x2 = b.left - rc.left - 4, y2 = b.top + b.height / 2 - rc.top;
			const k = S.estado[i] === 'ok' ? 1 : S.estado[i] === 'ko' ? 2 : 0;
			const c = ['#3BAA4A', '#046342', '#C2410C'][k];
			s += `<path d="M${x1},${y1} C${x1 + 70},${y1} ${x2 - 70},${y2} ${x2},${y2}" stroke="${c}" marker-end="url(#pt${k})" ${k === 2 ? 'stroke-dasharray="10 7"' : ''}/>`;
		});
		$('#fl').innerHTML = s;
	}
	const rs = () => flechas(); window.addEventListener('resize', rs); window.addEventListener('scroll', rs, {passive: true}); limpiar.push(() => { window.removeEventListener('resize', rs); window.removeEventListener('scroll', rs); });
	pinta();
	function final() {
		pantallaFinal({id: sid, pct: S.primera * 10, grande: `${S.primera} / 10`, txt: 'aciertos a la primera', extra: r.destinos.map((d) => `<div class="explica bien" style="text-align:left;align-self:stretch"><div class="et">${esc(d.texto)}</div>${esc(d.resumen)}</div>`).join(''), otra: () => vUnir(r, volver, sid), volver});
	}
}

// ================= CLASIFICAR EN CAJAS (genérico) =================
// cfg: {titulo, consigna, cajas:[{id,texto,color,icoHtml}], fichas:[{t,s,etq,icoHtml,explica}], final(primera,total)}
function vClasificar(cfg) {
	const S = {donde: {}, sel: -1, estado: {}, primera: null};
	const F = cfg.fichas;
	const cols = cfg.cajas.length;
	app.innerHTML = titulo(cfg.titulo, cfg.consigna) + `
		<div class="barra"><span class="marcador">Colocadas <b id="n">0</b> / ${F.length}</span><span class="esp"></span><button class="btn" id="comp" disabled>Comprobar</button></div>
		<div class="bandeja" id="band" data-soltar data-caja=""></div>
		<div class="cajas" style="grid-template-columns:repeat(auto-fit,minmax(${cols > 3 ? 220 : 260}px,1fr))">${cfg.cajas.map((c) => `<div class="caja ${c.color === '#F8CF3D' ? 'clara' : ''}" data-soltar data-caja="${c.id}"><div class="cab-caja" style="background:${c.color}">${c.icoHtml || ''}<span>${esc(c.texto)}</span></div><div class="dentro"></div></div>`).join('')}</div><div id="msg"></div>`;
	const piezas = F.map((f, i) => {
		const el = document.createElement('div');
		el.className = 'pieza' + (f.icoHtml ? ' con-ico' : ''); el.dataset.i = i;
		arrastrable(el, (t) => mueve(i, t.dataset.caja), () => { if (S.estado[i] === 'ok') return; S.sel = S.sel === i ? -1 : i; pinta(); });
		return el;
	});
	const mueve = (i, caja) => { if (S.estado[i] === 'ok') return; if (caja) S.donde[i] = caja; else delete S.donde[i]; delete S.estado[i]; S.sel = -1; pinta(); };
	$$('[data-soltar]').forEach((c) => c.addEventListener('click', (e) => { if (S.sel >= 0 && !e.target.closest('.pieza')) mueve(S.sel, c.dataset.caja); }));
	$('#comp').onclick = () => {
		let ok = 0;
		F.forEach((f, i) => { S.estado[i] = S.donde[i] === f.s ? 'ok' : 'ko'; if (S.estado[i] === 'ok') ok++; });
		if (S.primera === null) S.primera = ok;
		pinta();
		if (ok === F.length) setTimeout(() => cfg.final(S.primera, F.length), 1100);
		else $('#msg').innerHTML = `<div class="aviso ama">Tienes ${ok} de ${F.length} bien. Mueve las tarjetas en naranja y vuelve a comprobar.</div>`;
	};
	function pinta() {
		const band = $('#band');
		piezas.forEach((el, i) => {
			const f = F[i];
			el.classList.toggle('sel', S.sel === i); el.classList.toggle('ok', S.estado[i] === 'ok'); el.classList.toggle('ko', S.estado[i] === 'ko');
			const marca = S.estado[i] === 'ok' ? '<span class="marca">✓</span>' : S.estado[i] === 'ko' ? '<span class="marca">✗</span>' : '';
			el.innerHTML = (f.icoHtml || '') + `<span>${marca}${esc(f.t)}${S.estado[i] && f.etq ? `<br><span class="etq">${esc(f.etq)}</span>` : ''}</span>`;
			const dest = S.donde[i] ? $(`.caja[data-caja="${S.donde[i]}"] .dentro`) : band;
			if (el.parentNode !== dest) dest.appendChild(el);
		});
		const quedan = F.length - Object.keys(S.donde).length;
		$('.vacio', band)?.remove();
		if (!quedan) band.insertAdjacentHTML('beforeend', '<span class="vacio">Todas colocadas. Pulsa «Comprobar».</span>');
		$('#n').textContent = F.length - quedan;
		$('#comp').disabled = quedan > 0;
	}
	pinta();
}
function vCajas(r, volver, sid) {
	const fichas = baraja(r.cajas.flatMap((c) => toma(r.bolsa.filter((b) => b.s === c.id), 3))).map((b) => ({t: b.t, s: b.s, etq: b.esp}));
	vClasificar({titulo: r.titulo, consigna: r.consigna, cajas: r.cajas.map((c) => ({...c, icoHtml: icoT(c.icono)})), fichas,
		final: (pr, tot) => pantallaFinal({id: sid, pct: Math.round((100 * pr) / tot), grande: `${pr} / ${tot}`, txt: 'aciertos a la primera', extra: `<p style="text-align:left">${esc(r.intro)}</p>` + r.cajas.map((c) => `<div class="explica bien" style="text-align:left;align-self:stretch"><div class="et">${esc(c.texto)}</div>${esc(c.def)}</div>`).join(''), otra: () => vCajas(r, volver, sid), volver})});
}
function vClasificaPorcino(a, volver, sid) {
	const colores = ['#046342', '#1E5E8C', '#6B7280'];
	const fichas = baraja(a.elementos).map((e) => ({t: e.texto, s: e.caja, icoHtml: icoP(e.icono), clave: e.clave}));
	vClasificar({titulo: sinSaltos(a.titulo), consigna: (a.pregunta ? a.pregunta + ' ' : '') + 'Arrastra cada tarjeta a su grupo, o púlsala y después pulsa el grupo.',
		cajas: a.cajas.map((c, i) => ({id: c.id, texto: c.texto, color: colores[i % 3]})), fichas,
		final: (pr, tot) => pantallaFinal({id: sid, pct: Math.round((100 * pr) / tot), grande: `${pr} / ${tot}`, txt: 'aciertos a la primera',
			extra: `<ul class="lista-def" style="text-align:left">${a.elementos.map((e) => `<li class="ok"><span class="num">✓</span><span>${esc(a.clips[e.clave] || e.texto)}</span></li>`).join('')}</ul><div class="aviso">${esc(a.clips.final || a.fin || '')}</div>`,
			otra: () => vClasificaPorcino(a, volver, sid), volver})});
}

// ================= ¿APTO PARA EL VIAJE? =================
function vApto(r, volver, sid) {
	const mazo = baraja([...toma(r.bolsa.filter((b) => b.s), 5), ...toma(r.bolsa.filter((b) => !b.s), 7)]);
	const S = {k: 0, res: [], bloq: false};
	app.innerHTML = titulo(r.titulo, r.consigna) + `<div class="barra"><span class="marcador">Aciertos <b id="ac">0</b></span><span class="marcador">Tarjeta <b id="k">1</b> / ${mazo.length}</span></div>
		<div class="apto"><div class="mazo"><div class="progreso"><div id="prog" style="width:0"></div></div><div class="tarjeta caso" id="caso"></div>
		<div class="decide"><button class="btn no" id="no">← ${icoTxt('No apto')}</button><button class="btn" id="si">${icoTxt('Apto')} →</button></div></div>
		<div class="tarjeta panel"><h3>Corrección</h3><div class="historial" id="hist"><p class="nota">Aquí verás la corrección de cada tarjeta.</p></div></div></div>`;
	function icoTxt(t) { return t; }
	function muestra() {
		const c = mazo[S.k];
		const caso = $('#caso');
		caso.className = 'tarjeta caso'; caso.style.transform = '';
		caso.innerHTML = `<div class="icos">${icoT(c.i)}${c.i2 ? icoT(c.i2) : ''}</div><div class="txt">${esc(c.t)}</div>`;
		$('#k').textContent = S.k + 1; $('#prog').style.width = (100 * S.k) / mazo.length + '%';
	}
	function decide(apto) {
		if (S.bloq || S.k >= mazo.length) return;
		S.bloq = true;
		const c = mazo[S.k], ok = c.s === apto;
		S.res.push({c, ok});
		$('#ac').textContent = S.res.filter((x) => x.ok).length;
		$('#caso').classList.add(apto ? 'va-der' : 'va-izq');
		const hist = $('#hist'); $('.nota', hist)?.remove();
		hist.insertAdjacentHTML('afterbegin', `<div class="corr ${ok ? 'ok' : 'ko'}"><div class="r">${ok ? '✓ Correcto' : '✗ Incorrecto'} · ${c.s ? 'Apto' : 'No apto'}</div><div><b>${esc(c.t)}</b></div><div>${esc(c.e)}</div><div class="tema">Tema <span>${esc(c.tema)}</span></div></div>`);
		setTimeout(() => { S.k++; S.bloq = false; if (S.k < mazo.length) muestra(); else final(); }, 420);
	}
	$('#no').onclick = () => decide(false); $('#si').onclick = () => decide(true);
	const tecla = (e) => { if (e.key === 'ArrowLeft') decide(false); if (e.key === 'ArrowRight') decide(true); };
	document.addEventListener('keydown', tecla); limpiar.push(() => document.removeEventListener('keydown', tecla));
	const caso = $('#caso');
	caso.addEventListener('pointerdown', (e) => {
		const x0 = e.clientX; let dx = 0;
		const mv = (ev) => { dx = ev.clientX - x0; caso.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`; };
		const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); if (Math.abs(dx) > 110) decide(dx > 0); else caso.style.transform = ''; };
		document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
	});
	muestra();
	function final() {
		const ok = S.res.filter((x) => x.ok).length, mal = S.res.filter((x) => !x.ok);
		pantallaFinal({id: sid, pct: Math.round((100 * ok) / mazo.length), grande: `${ok} / ${mazo.length}`, txt: 'aciertos',
			extra: mal.length ? `<h3 style="color:var(--naranja)">Tarjetas falladas</h3>` + mal.map((x) => `<div class="corr ko" style="text-align:left;align-self:stretch"><div class="r">${x.c.s ? 'Apto' : 'No apto'}</div><b>${esc(x.c.t)}</b><div>${esc(x.c.e)}</div><div class="tema">Tema <span>${esc(x.c.tema)}</span></div></div>`).join('') : '<p>¡Sin ningún fallo!</p>',
			otra: () => vApto(r, volver, sid), volver});
	}
}

// ================= PLANIFICA EL VIAJE =================
function vPlanifica(r, volver, sid) {
	const esc3 = toma(r.escenarios, 3);
	const st = Object.fromEntries(esc3.map((e) => [e.id, {piezas: [], marcas: null, ok1: false, req: null, reqMarcas: null, ok2: false, pistas: 0}]));
	let act = esc3[0].id;
	const NOM = {V: 'Viaje', D: 'Descanso', A: 'Parada para dar agua', X: 'Descarga', C: 'Conducción', P45: 'Pausa 45 min', P15: 'Pausa 15 min', P30: 'Pausa 30 min'};
	const ICO = {V: 'camion', D: 'reloj', A: 'gota', X: 'vacas', C: 'camion', P45: 'reloj', P15: 'reloj', P30: 'reloj'};
	const DUR = {A: 0, X: 0, P45: 0.75, P15: 0.25, P30: 0.5};
	const horas = (h) => (h % 1 ? `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min` : `${h} h`);
	app.innerHTML = titulo(r.titulo, r.consigna) + `<div class="pestanas" id="tabs"></div><div id="cuerpo"></div>
		<div class="barra"><span class="esp"></span><button class="btn sec" id="otra">Otra partida</button></div>`;
	$('#otra').onclick = () => vPlanifica(r, volver, sid);
	function tabs() {
		$('#tabs').innerHTML = esc3.map((e) => `<button class="pestana ${e.id === act ? 'on' : ''} ${hecho(e) ? 'hecha' : ''}" data-id="${e.id}">${icoT(e.icono)}${esc(e.titulo)}</button>`).join('');
		$$('#tabs .pestana').forEach((b) => b.onclick = () => { act = b.dataset.id; pinta(); });
	}
	const hecho = (e) => st[e.id].ok1 && (!e.largo || st[e.id].ok2);
	function evalua(e, pz) {
		// el descanso ya incluye dar agua: una parada de agua pegada a un descanso no cuenta como pieza aparte
		const junto = (i) => e.id !== 'equidos' && pz[i].t === 'A' && (pz[i - 1]?.t === 'D' || pz[i + 1]?.t === 'D');
		const idx = pz.map((_, i) => i).filter((i) => !junto(i));
		const pz2 = idx.map((i) => pz[i]);
		// devuelve las marcas en el orden de las piezas que ve el alumno (el agua junto al descanso, en verde)
		const aPiezas = (m) => { const out = pz.map((_, i) => junto(i)); idx.forEach((i, k) => { out[i] = m[k]; }); return out; };
		const seq = pz2.map((p) => (p.h !== undefined ? [p.t, p.h] : [p.t]));
		const marca = seq.map(() => false);
		if (e.corto) { seq.forEach((s, i) => { marca[i] = s[0] === 'V' && s[1] <= 8 && seq.length === 1; }); return {marca: aPiezas(marca), ok: seq.length === 1 && marca[0]}; }
		const candidatos = e.conductor ? [[['C', 4.5], ['P45'], ['C', 4.5]], [['C', 4.5], ['P15'], ['P30'], ['C', 4.5]]] : [e.sol];
		let mejor = null;
		for (const sol of candidatos) {
			// el agua junto al descanso no cuenta como pieza aparte (el descanso es «con agua»); en équidos, descanso = parada con agua
			const m = seq.map((s, i) => {
				const o = sol[i]; if (!o) return false;
				const t = e.id === 'equidos' && s[0] === 'D' ? 'A' : s[0];
				if (s[0] === 'D' && e.id !== 'equidos' && !(s[1] >= 1)) return false; // el descanso dura al menos 1 h (en équidos basta la parada con agua cada 8 h)
				return t === o[0] && (o[1] === undefined || s[0] === 'D' || o[1] === s[1]);
			});
			const aciertos = m.filter(Boolean).length;
			if (!mejor || aciertos > mejor.a) mejor = {m, a: aciertos, ok: aciertos === sol.length && seq.length === sol.length};
		}
		return {marca: aPiezas(mejor.m), ok: mejor.ok};
	}
	// pistas sacadas de la propia solución: 1) qué piezas y en qué orden; 2) cuántas horas lleva cada tramo
	function pistas(e) {
		if (e.corto) return ['Basta con una sola pieza de viaje.', 'El viaje tiene que durar menos de 8 h.'];
		if (e.conductor) return ['Necesitas: Conducción → Pausa → Conducción (la pausa puede ser de 45 min, o de 15 min y luego 30 min).', 'Cada tramo de conducción dura 4 h 30 min.'];
		const sol = e.sol.map((x) => (e.id === 'equidos' && x[0] === 'A' ? ['D'] : x));
		const vs = sol.filter((x) => x[0] === 'V').map((x) => horas(x[1]));
		return [`<span>Necesitas ${sol.length} piezas, en este orden:</span> ${sol.map((x) => `<span>${NOM[x[0]]}</span>`).join(' → ')}.`, vs.length > 1 ? `<span>Cada tramo de viaje dura ${vs[0]}.</span>` : `<span>El viaje dura ${vs[0]}.</span>`];
	}
	function pinta() {
		tabs();
		const e = esc3.find((x) => x.id === act), s = st[e.id];
		const tipos = e.conductor ? ['C', 'P45', 'P15', 'P30'] : ['V', 'D', 'X']; // el agua se da durante el descanso: no hay pieza aparte
		const total = s.piezas.reduce((a, p) => a + (p.h ?? DUR[p.t]), 0);
		let h = `<div class="tarjeta panel"><h3>${esc(e.titulo)}</h3><p style="margin:0 0 6px;font-weight:600">${esc(e.pide)}</p>
			${e.conductor ? '' : '<p class="nota ayuda-plan"><b>Descanso:</b> parada en la que los animales descansan; durante el descanso se les da agua y, si es necesario, alimento. Ajusta las horas de cada pieza con − y +.</p>'}
			<div class="paleta">${tipos.map((t) => `<button class="btn sec peq" data-t="${t}" ${s.ok1 ? 'disabled' : ''}>${icoT(ICO[t])} + ${NOM[t]}</button>`).join('')}</div>
			<div class="linea"><div class="eje" id="eje">${s.piezas.map((p, i) => {
				const d = p.h ?? DUR[p.t], w = Math.max(d, 0) / 30 * 100;
				const mk = s.marcas ? (s.marcas[i] ? 'ok' : 'ko') : '';
				const ctl = s.ok1 ? '' : `<div class="ctl">${p.h !== undefined ? `<button data-a="-" data-i="${i}" aria-label="Menos">−</button><button data-a="+" data-i="${i}" aria-label="Más">+</button>` : ''}<button class="x" data-a="x" data-i="${i}" aria-label="Quitar">×</button></div>`;
				return `<div class="tramo ${p.t} ${mk}" style="width:${w}%">${ctl}<span>${NOM[p.t]}</span>${p.h !== undefined ? `<span>${horas(p.h)}</span>` : ''}</div>`;
			}).join('')}</div>
			<div class="marcas">${[0, 4, 8, 12, 16, 20, 24, 28].map((x) => `<span style="left:${(x / 30) * 100}%">${x} h</span>`).join('')}</div></div>
			<div class="barra"><span class="marcador">Total <b>${horas(total)}</b></span><span class="esp"></span>${s.ok1 ? '' : `<button class="btn sec peq" id="pista" ${s.pistas >= 2 ? 'disabled' : ''}>Pista</button><button class="btn sec peq" id="vaciar">Vaciar</button><button class="btn" id="comp1" ${s.piezas.length ? '' : 'disabled'}>Comprobar</button>`}</div>
			${s.pistas && !s.ok1 ? `<div class="explica pista">${pistas(e).slice(0, s.pistas).map((t, i) => `<div><b>Pista ${i + 1}:</b> ${/^</.test(t) ? t : `<span>${esc(t)}</span>`}</div>`).join('')}</div>` : ''}
			<div id="res1">${s.marcas ? (s.ok1 ? `<div class="explica bien"><div class="et">✓ ¡Bien planificado!</div>${esc(e.e)}<div class="ref">Tema <span>${esc(e.tema)}</span></div></div>` : `<div class="explica mal"><div class="et">✗ Revisa las piezas en naranja</div>${s.piezas.length < (e.sol || [1, 1, 1]).length ? '<span>Faltan piezas.</span> ' : ''}<span>Prueba otra vez.</span></div>`) : ''}</div></div>`;
		if (s.ok1 && e.largo) {
			if (!s.req) s.req = baraja(r.requisitos).map((q) => ({...q, m: false}));
			h += `<div class="tarjeta panel" style="margin-top:18px"><h3>Paso 2 · ¿Qué necesita el vehículo en un viaje de más de 8 horas?</h3><p class="nota">Marca solo los requisitos reales.</p><div class="requisitos">${s.req.map((q, i) => `<label class="req ${s.reqMarcas ? (s.reqMarcas[i] ? 'ok' : 'ko') : ''}"><input type="checkbox" data-q="${i}" ${q.m ? 'checked' : ''} ${s.ok2 ? 'disabled' : ''}>${esc(q.t)}</label>`).join('')}</div>
				<div class="barra">${s.ok2 ? '<div class="aviso" style="margin:0">✓ Requisitos correctos. Escenario completado.</div>' : '<button class="btn" id="comp2">Comprobar</button>'}${s.reqMarcas && !s.ok2 ? '<span class="nota">Corrige las casillas en naranja.</span>' : ''}</div></div>`;
		}
		const quedan = esc3.filter((x) => !hecho(x));
		if (!quedan.length) h += `<div class="aviso" style="margin-top:18px"><span style="flex:1">¡Has completado los tres escenarios!</span><button class="btn ama" id="fin">Ver resultado</button></div>`;
		else if (hecho(e)) h += `<div class="aviso" style="margin-top:18px"><span style="flex:1">Escenario completado. Te quedan ${quedan.length}.</span><button class="btn ama" id="sig">Siguiente escenario</button></div>`;
		$('#cuerpo').innerHTML = h;
		$$('.paleta button').forEach((b) => b.onclick = () => { const t = b.dataset.t; s.piezas.push(t === 'V' || t === 'C' || t === 'D' ? {t, h: 0} : {t}); /* las horas empiezan en 0: las pone el alumno */ s.marcas = null; pinta(); });
		$$('.ctl button').forEach((b) => b.onclick = () => {
			const p = s.piezas[+b.dataset.i];
			if (b.dataset.a === 'x') s.piezas.splice(+b.dataset.i, 1);
			else { const paso = p.t === 'C' ? 0.5 : 1; p.h = Math.min(30, Math.max(0, p.h + (b.dataset.a === '+' ? paso : -paso))); }
			s.marcas = null; pinta();
		});
		$('#pista') && ($('#pista').onclick = () => { s.pistas = Math.min(2, s.pistas + 1); pinta(); });
		$('#vaciar') && ($('#vaciar').onclick = () => { s.piezas = []; s.marcas = null; pinta(); });
		$('#comp1') && ($('#comp1').onclick = () => { const ev = evalua(e, s.piezas); s.marcas = ev.marca; s.ok1 = ev.ok; s.int1 = (s.int1 || 0) + 1; pinta(); });
		$$('[data-q]').forEach((c) => c.onchange = () => { s.req[+c.dataset.q].m = c.checked; s.reqMarcas = null; pinta(); });
		$('#comp2') && ($('#comp2').onclick = () => { s.reqMarcas = s.req.map((q) => q.m === q.s); s.ok2 = s.reqMarcas.every(Boolean); s.int2 = (s.int2 || 0) + 1; pinta(); });
		$('#sig') && ($('#sig').onclick = () => { act = quedan[0].id; pinta(); });
		$('#fin') && ($('#fin').onclick = final);
	}
	pinta();
	function final() {
		const primera = esc3.filter((e) => st[e.id].int1 === 1).length;
		pantallaFinal({id: sid, pct: Math.round((100 * primera) / 3), grande: '3 / 3', txt: `escenarios resueltos · ${primera} a la primera`,
			extra: esc3.map((e) => `<div class="explica bien" style="text-align:left;align-self:stretch"><div class="et">${esc(e.titulo)}</div>${esc(e.e)}</div>`).join(''), otra: () => vPlanifica(r, volver, sid), volver});
	}
}

// ================= INSPECCIONA EL VEHÍCULO =================
function vInspecciona(r, volver, sid) {
	const st = Object.fromEntries(r.pestanas.map((p) => [p.id, {res: {}, ops: p.puntos.map((pt) => baraja(pt.o.map((o, k) => ({o, ok: k === 0}))))}]));
	let act = r.pestanas[0].id, abierto = -1;
	app.innerHTML = titulo(r.titulo, r.consigna) + `<div class="pestanas" id="tabs"></div><div id="cuerpo"></div>`;
	function pinta() {
		const pes = r.pestanas.find((p) => p.id === act), s = st[act];
		const n = Object.keys(s.res).length;
		$('#tabs').innerHTML = r.pestanas.map((p) => `<button class="pestana ${p.id === act ? 'on' : ''} ${Object.keys(st[p.id].res).length === p.puntos.length ? 'hecha' : ''}" data-id="${p.id}">${icoT(p.icono)}${esc(p.titulo)}</button>`).join('');
		$$('#tabs .pestana').forEach((b) => b.onclick = () => { act = b.dataset.id; abierto = -1; pinta(); });
		const pt = pes.puntos[abierto];
		let panel = `<h3>Revisados ${n} / ${pes.puntos.length}</h3>`;
		if (!pt) panel += '<p class="nota">Pulsa un punto numerado del dibujo para revisarlo.</p>';
		else {
			const res = s.res[abierto];
			panel += `<div class="et" style="font-weight:800;color:var(--verde)">${abierto + 1}. ${esc(pt.n)}</div><p style="font-weight:700;font-size:17px;margin:6px 0 0">${esc(pt.q)}</p><div class="opciones">${s.ops[abierto].map((o, k) => {
				const cls = res ? (o.ok ? 'ok' : res.k === k ? 'ko' : '') : '';
				return `<button class="opcion ${cls}" data-k="${k}" ${res ? 'disabled' : ''}><span class="l">${LETRAS[k]}</span><span>${esc(o.o)}</span></button>`;
			}).join('')}</div>`;
			if (res) panel += `<div class="explica ${res.ok ? 'bien' : 'mal'}"><div class="et">${res.ok ? '✓ Correcto' : '✗ No es correcto'}</div>${res.ok ? '' : `La respuesta es: <b>${esc(pt.o[0])}</b>. `}${esc(pt.e)}<div class="ref">Tema <span>${esc(pt.tema)}</span></div></div>`;
		}
		const malos = Object.entries(s.res).filter(([, v]) => !v.ok).length;
		const todo = r.pestanas.every((p) => Object.keys(st[p.id].res).length === p.puntos.length);
		$('#cuerpo').innerHTML = `<div class="insp"><div class="lamina" style="aspect-ratio:${pes.ratio}"><img src="${pes.img}" alt="${esc(pes.titulo)}">${pes.puntos.map((p, i) => {
			const v = s.res[i]; return `<button class="punto ${i === abierto ? 'abierto' : v ? (v.ok ? 'ok' : 'ko') : ''}" style="left:${p.x}%;top:${p.y}%" data-i="${i}" title="${esc(p.n)}">${v ? (v.ok ? '✓' : '✗') : i + 1}</button>`;
		}).join('')}${n === pes.puntos.length ? '<div class="sello">Vehículo listo para salir</div>' : ''}</div>
			<div class="tarjeta panel">${panel}<div class="barra">${malos && n === pes.puntos.length ? `<button class="btn sec peq" id="rep">Repetir los ${malos} fallados</button>` : ''}${todo ? '<button class="btn ama" id="fin">Ver resultado</button>' : ''}</div></div></div>`;
		$$('.punto').forEach((b) => b.onclick = () => { abierto = +b.dataset.i; pinta(); });
		$$('.opcion').forEach((b) => b.onclick = () => { const k = +b.dataset.k; s.res[abierto] = {k, ok: s.ops[abierto][k].ok}; if (!s.primera) s.primera = {}; if (s.primera[abierto] === undefined) s.primera[abierto] = s.res[abierto].ok; pinta(); });
		$('#rep') && ($('#rep').onclick = () => { Object.keys(s.res).forEach((k) => { if (!s.res[k].ok) { delete s.res[k]; s.ops[k] = baraja(s.ops[k]); } }); abierto = -1; pinta(); });
		$('#fin') && ($('#fin').onclick = final);
	}
	pinta();
	function final() {
		let ok = 0, tot = 0;
		const filas = r.pestanas.map((p) => { const a = Object.values(st[p.id].primera || {}).filter(Boolean).length; ok += a; tot += p.puntos.length; return `<li class="ok"><span class="num">✓</span><span>${esc(p.titulo)}: <b>${a} / ${p.puntos.length}</b> a la primera</span></li>`; }).join('');
		pantallaFinal({id: sid, pct: Math.round((100 * ok) / tot), grande: `${ok} / ${tot}`, txt: 'aciertos a la primera', extra: `<ul class="lista-def" style="align-self:stretch">${filas}</ul>`, otra: () => vInspecciona(r, volver, sid), volver});
	}
}

// ================= ORDENAR (genérico) =================
// cfg: {titulo, consigna, pasos:[texto en orden correcto], tabsHtml, alTerminar(cont), cuerpoFinal}
function vOrdenar(cfg, cont) {
	const N = cfg.pasos.length;
	const S = {hueco: Array(N).fill(null), estado: Array(N).fill(null), sel: null, intentos: 0, hecho: false};
	const pend = baraja(cfg.pasos.map((_, i) => i));
	cont.innerHTML = `<div class="barra"><span class="marcador">Intentos <b id="int">0</b></span><span class="esp"></span><button class="btn" id="comp" disabled>Comprobar</button></div>
		<div class="ordena"><div class="huecos">${cfg.pasos.map((_, i) => `<div class="hueco"><span class="n">${i + 1}</span><div class="sitio" data-soltar data-h="${i}"></div></div>`).join('')}</div>
		<div><div class="pendientes" id="pend" data-soltar data-h=""></div></div></div><div id="msg"></div><div id="extra"></div>`;
	const piezas = cfg.pasos.map((t, i) => {
		const el = document.createElement('div'); el.className = 'pieza'; el.dataset.p = i;
		arrastrable(el, (d) => coloca(i, d.dataset.h === '' ? null : +d.dataset.h), () => {
			const h = S.hueco.indexOf(i);
			if (h >= 0 && S.estado[h] === 'ok') return;
			if (h >= 0) coloca(i, null);
			else coloca(i, S.hueco.indexOf(null));
		});
		return el;
	});
	function coloca(p, h) {
		if (S.hecho) return;
		const viejo = S.hueco.indexOf(p);
		if (viejo >= 0) { if (S.estado[viejo] === 'ok') return; S.hueco[viejo] = null; S.estado[viejo] = null; }
		if (h !== null && h >= 0) {
			if (S.estado[h] === 'ok') { if (viejo >= 0) S.hueco[viejo] = p; return pinta(); }
			const ocup = S.hueco[h];
			if (ocup !== null && viejo >= 0) S.hueco[viejo] = ocup; // intercambio
			S.hueco[h] = p; S.estado[h] = null;
		}
		pinta();
	}
	$('#comp', cont).onclick = () => {
		S.intentos++; $('#int', cont).textContent = S.intentos;
		S.hueco.forEach((p, h) => { S.estado[h] = p === h ? 'ok' : 'ko'; });
		const primero = S.estado.indexOf('ko');
		if (primero < 0) { S.hecho = true; pinta(); $('#msg', cont).innerHTML = `<div class="aviso">${S.intentos === 1 ? '✓ ¡Orden correcto a la primera!' : '✓ ¡Orden correcto!'}</div>`; cfg.alTerminar($('#extra', cont), S.intentos); }
		else { pinta(); $('#msg', cont).innerHTML = `<div class="aviso ama">Pista: el paso ${primero + 1} no está en su sitio. Los pasos en verde ya no se mueven.</div>`; }
	};
	function pinta() {
		piezas.forEach((el, i) => {
			const h = S.hueco.indexOf(i);
			el.classList.toggle('ok', h >= 0 && S.estado[h] === 'ok'); el.classList.toggle('ko', h >= 0 && S.estado[h] === 'ko');
			el.innerHTML = (h >= 0 && S.estado[h] === 'ok' ? '<span class="marca">✓</span>' : h >= 0 && S.estado[h] === 'ko' ? '<span class="marca">✗</span>' : '') + esc(cfg.pasos[i]);
			const dest = h >= 0 ? $(`.sitio[data-h="${h}"]`, cont) : $('#pend', cont);
			if (el.parentNode !== dest) dest.appendChild(el);
		});
		// orden estable de pendientes
		pend.forEach((i) => { if (S.hueco.indexOf(i) < 0) $('#pend', cont).appendChild(piezas[i]); });
		$('#comp', cont).disabled = S.hueco.includes(null) || S.hecho;
	}
	pinta();
}
function vOrdenaBat(r, volver, sid) {
	const hechas = {};
	let act = r.situaciones[0].id;
	app.innerHTML = titulo(r.titulo, r.consigna) + `<div class="pestanas" id="tabs"></div><div class="tarjeta panel" id="cuerpo"></div>`;
	function tabs() {
		$('#tabs').innerHTML = r.situaciones.map((s) => `<button class="pestana ${s.id === act ? 'on' : ''} ${hechas[s.id] ? 'hecha' : ''}" data-id="${s.id}">${icoT(s.icono)}${esc(s.titulo)}</button>`).join('');
		$$('#tabs .pestana').forEach((b) => b.onclick = () => { act = b.dataset.id; abre(); });
	}
	function abre() {
		tabs();
		const s = r.situaciones.find((x) => x.id === act);
		const c = $('#cuerpo');
		c.innerHTML = `<h3>${esc(s.titulo)} <span class="nota">· Tema <span>${esc(s.tema)}</span></span></h3><div id="zona"></div>`;
		vOrdenar({pasos: s.pasos, alTerminar: (ex, intentos) => {
			const termina = () => {
				hechas[s.id] = intentos; tabs();
				const quedan = r.situaciones.filter((x) => !hechas[x.id]);
				ex.insertAdjacentHTML('beforeend', quedan.length ? `<div class="aviso"><span style="flex:1">Situación completada. Te quedan ${quedan.length}.</span><button class="btn ama" id="sig">Siguiente situación</button></div>` : `<div class="aviso"><span style="flex:1">¡Has completado las cuatro situaciones!</span><button class="btn ama" id="fin">Ver resultado</button></div>`);
				$('#sig') && ($('#sig').onclick = () => { act = quedan[0].id; abre(); });
				$('#fin') && ($('#fin').onclick = final);
			};
			if (s.final) ex.insertAdjacentHTML('beforeend', `<div class="explica bien">${esc(s.final)}</div>`);
			if (s.firmas) return firmas(s, ex, termina);
			if (s.ysi) return ysi(s, ex, termina);
			termina();
		}}, $('#zona'));
	}
	function firmas(s, ex, termina) {
		const ops = [...new Set(s.firmas)];
		ex.insertAdjacentHTML('beforeend', `<div class="explica bien" id="firmas"><div class="et">Segundo paso: ¿quién firma cada parte?</div>${s.pasos.map((p, i) => `<div class="firma" style="margin-top:10px"><b>${i + 1}. ${esc(p)}</b><select data-i="${i}"><option value="">Elige quién firma…</option>${baraja(ops).map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></div>`).join('')}<div class="barra"><button class="btn" id="compf">Comprobar firmas</button><span id="msgf"></span></div></div>`);
		$('#compf').onclick = () => {
			let ok = 0;
			$$('#firmas select').forEach((sel) => { const b = sel.value === s.firmas[+sel.dataset.i]; sel.style.borderColor = b ? 'var(--verde)' : 'var(--naranja)'; sel.style.background = b ? 'var(--verdecl)' : 'var(--naranjacl)'; if (b) ok++; });
			if (ok === s.pasos.length) { $('#compf').remove(); $('#msgf').innerHTML = '<b style="color:var(--verde)">✓ Firmas correctas</b>'; termina(); }
			else $('#msgf').innerHTML = `<span class="nota">${ok} de ${s.pasos.length} bien. Corrige las marcadas en naranja.</span>`;
		};
	}
	function ysi(s, ex, termina) {
		const q = s.ysi[Math.floor(Math.random() * s.ysi.length)];
		const ops = baraja(s.ysi.map((x) => x.s));
		ex.insertAdjacentHTML('beforeend', `<div class="explica bien" id="ysi"><div class="et">${esc(q.q)}</div><div class="opciones">${ops.map((o, k) => `<button class="opcion" data-o="${esc(o)}"><span class="l">${LETRAS[k]}</span><span>${esc(o)}</span></button>`).join('')}</div></div>`);
		$$('#ysi .opcion').forEach((b) => b.onclick = () => {
			const ok = b.dataset.o === q.s;
			b.classList.add(ok ? 'ok' : 'ko');
			if (ok) { $$('#ysi .opcion').forEach((x) => x.disabled = true); termina(); }
		});
	}
	abre();
	function final() {
		const primera = Object.values(hechas).filter((v) => v === 1).length;
		pantallaFinal({id: sid, pct: Math.round((100 * primera) / 4), grande: '4 / 4', txt: `situaciones completadas · ${primera} a la primera`,
			extra: `<ul class="lista-def" style="align-self:stretch">${r.situaciones.map((s) => `<li class="ok"><span class="num">✓</span><span><span>${esc(s.titulo)}</span> · <span>Intentos: ${hechas[s.id]}</span></span></li>`).join('')}</ul>`, otra: () => vOrdenaBat(r, volver, sid), volver});
	}
}
function vOrdenaPorcino(a, volver, sid) {
	const orden = a.solucion.split('').map((l) => a.tarjetas[LETRAS.indexOf(l)].texto);
	app.innerHTML = titulo(sinSaltos(a.titulo), a.consigna + ' Arrastra cada paso a su hueco, o púlsalo para ponerlo en el siguiente hueco libre.') + '<div class="tarjeta panel" id="zona"></div>';
	vOrdenar({pasos: orden, alTerminar: (ex, intentos) => {
		const expl = orden.map((_, i) => (a.clips['paso' + (i + 1)] || '').replace(/^[^:]{0,40}:\s*/, '')).map((t) => t.charAt(0).toUpperCase() + t.slice(1));
		ex.innerHTML = `<ul class="lista-def" style="margin-top:16px">${expl.map((t, i) => `<li class="ok"><span class="num">${i + 1}</span><span>${esc(t)}</span></li>`).join('')}</ul><div class="aviso"><span style="flex:1">${esc(a.clips.final || a.fin)}</span><button class="btn ama" id="otra">Volver a empezar</button><a class="btn sec" style="background:#fff" href="${volver}">Volver al curso</a></div>`;
		$('#otra').onclick = () => vOrdenaPorcino(a, volver, sid);
		SCORM.puntua(sid, intentos === 1 ? 100 : Math.max(40, 100 - (intentos - 1) * 20));
	}}, $('#zona'));
}

// ================= ¿QUÉ HARÍAS TÚ? =================
function vHarias(a, volver, sid) {
	const S = {k: 0, ok: 0, res: []};
	app.innerHTML = titulo(sinSaltos(a.titulo), 'Lee cada situación y elige qué harías tú: A, B o C.') + `<div class="barra"><span class="marcador">Situación <b id="k">1</b> / ${a.situaciones.length}</span><span class="marcador">Aciertos <b id="ac">0</b></span></div><div id="zona"></div>`;
	function muestra() {
		const s = a.situaciones[S.k];
		$('#k').textContent = S.k + 1;
		$('#zona').innerHTML = `<div class="tarjeta situ"><div class="arriba">${icoP(s.icono)}<div class="q">${esc(s.texto)}</div></div><div class="opciones">${s.opciones.map((o, k) => `<button class="opcion" data-k="${k}"><span class="l">${LETRAS[k]}</span><span>${esc(o)}</span></button>`).join('')}</div><div id="r"></div></div>`;
		$$('#zona .opcion').forEach((b) => b.onclick = () => {
			const k = +b.dataset.k, bien = LETRAS.indexOf(s.correcta), ok = k === bien;
			if (ok) S.ok++;
			S.res.push(ok); $('#ac').textContent = S.ok;
			$$('#zona .opcion').forEach((x, j) => { x.disabled = true; if (j === bien) x.classList.add('ok'); else if (j === k) x.classList.add('ko'); });
			const largo = (a.clips['r' + (S.k + 1)] || '').replace(/^¡Tiempo!\s*/, '');
			$('#r').innerHTML = `<div class="explica ${ok ? 'bien' : 'mal'}"><div class="et">${ok ? '✓ ¡Correcto!' : '✗ No es la mejor opción'}</div><b>${esc(s.explicacion)}.</b> ${esc(largo.replace(/^La correcta es la [ABC]\.\s*/, ''))}</div>
				<div class="barra"><span class="esp"></span><button class="btn" id="sig">${S.k + 1 < a.situaciones.length ? 'Siguiente situación' : 'Ver resultado'}</button></div>`;
			$('#sig').onclick = () => { S.k++; if (S.k < a.situaciones.length) muestra(); else final(); };
			$('#sig').focus();
		});
	}
	muestra();
	function final() {
		pantallaFinal({id: sid, pct: Math.round((100 * S.ok) / a.situaciones.length), grande: `${S.ok} / ${a.situaciones.length}`, txt: `aciertos<br><br><b>${esc(a.finTexto || '')}</b>`, otra: () => vHarias(a, volver, sid), volver});
	}
}

// ================= SCORM 1.2 (solo si se abre dentro de Moodle) =================
const SCORM = (() => {
	let api = null;
	for (let w = window, n = 0; w && n < 10; n++) { try { if (w.API) { api = w.API; break; } } catch (e) { break; } if (w.parent === w) { try { api = window.opener && window.opener.API; } catch (e) {} break; } w = w.parent; }
	const t0 = Date.now();
	let notas = {}, vistos = {};
	const set = (k, v) => { try { api.LMSSetValue(k, String(v)); } catch (e) {} };
	const get = (k) => { try { return api.LMSGetValue(k); } catch (e) { return ''; } };
	if (api) {
		try { api.LMSInitialize(''); } catch (e) {}
		try { const s = JSON.parse(get('cmi.suspend_data') || '{}'); notas = s.n || {}; vistos = s.v || {}; } catch (e) {}
		if (get('cmi.core.lesson_status') === 'not attempted') set('cmi.core.lesson_status', 'incomplete');
	}
	const total = () => Object.keys(window.DATOS_TOTAL || {}).length;
	function guarda() {
		if (!api) return;
		set('cmi.suspend_data', JSON.stringify({n: notas, v: vistos}).slice(0, 4000));
		const ids = Object.keys(window.DATOS_TOTAL || {});
		if (ids.length) {
			const hechos = ids.filter((i) => notas[i] !== undefined);
			const media = hechos.length ? Math.round(hechos.reduce((a, i) => a + notas[i], 0) / ids.length) : 0;
			set('cmi.core.score.min', 0); set('cmi.core.score.max', 100); set('cmi.core.score.raw', media);
			if (hechos.length === ids.length) set('cmi.core.lesson_status', 'completed');
		}
		try { api.LMSCommit(''); } catch (e) {}
	}
	function fin() {
		if (!api) return;
		const s = Math.round((Date.now() - t0) / 1000);
		set('cmi.core.session_time', `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
		set('cmi.core.exit', 'suspend');
		guarda();
		try { api.LMSFinish(''); } catch (e) {}
		api = null;
	}
	window.addEventListener('pagehide', fin); window.addEventListener('beforeunload', fin);
	return {
		activo: () => !!api,
		visto: (id) => { vistos[id] = 1; guarda(); },
		puntua: (id, pct) => { if (pct === undefined || id === undefined) return; notas[id] = Math.max(notas[id] || 0, Math.max(0, Math.min(100, pct))); guarda(); },
	};
})();

// actividades que cuentan para «completado» en el paquete de cada curso
window.DATOS_TOTAL = (() => {
	const o = {};
	if (!CURSO_FIJO || CURSO_FIJO === 'bat') { D.practicas.bat.forEach((p) => o['bat-' + p.id] = 1); Object.keys(D.recursos).forEach((k) => o['bat-' + k] = 1); }
	if (!CURSO_FIJO || CURSO_FIJO === 'porcino') { D.practicas.porcino.forEach((p) => o['porcino-' + p.id] = 1); D.actividades.forEach((a) => o['porcino-' + a.id] = 1); }
	return o;
})();

// ---------- móvil: girar a horizontal y pantalla completa ----------
// En un móvil en vertical, al abrir un juego (no en el inicio ni en la lista del curso) aparece una pantalla que pide girarlo: las actividades (unir con flechas,
// arrastrar, los dibujos) se ven enteras en horizontal. Se quita sola al girar, o con «Seguir en vertical».
const GIRO = (() => {
	const tactil = matchMedia('(pointer: coarse)').matches;
	const movil = tactil && Math.min(screen.width, screen.height) < 600;
	const mqV = matchMedia('(orientation: portrait)');
	const doc = document.documentElement;
	const puedeFS = !!(doc.requestFullscreen || doc.webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled);
	const enFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
	const KEY = 'inokuo-games-vertical';
	const descartado = () => { try { return sessionStorage.getItem(KEY) === location.hash; } catch (e) { return false; } };
	async function pantallaCompleta() {
		try {
			if (!enFS()) await (doc.requestFullscreen ? doc.requestFullscreen({navigationUI: 'hide'}) : doc.webkitRequestFullscreen());
			if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
		} catch (e) { /* el navegador no lo permite (p. ej. iPhone o dentro de Moodle): basta con girar el móvil */ }
	}
	// botón «Pantalla completa» en la cabecera (solo en pantallas táctiles que lo admiten)
	let btnFS = null;
	if (tactil && puedeFS) {
		btnFS = document.createElement('button');
		btnFS.type = 'button'; btnFS.className = 'btn sec peq btn-fs';
		const pinta = () => { btnFS.textContent = enFS() ? 'Salir de pantalla completa' : 'Pantalla completa'; };
		btnFS.onclick = () => (enFS() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : pantallaCompleta());
		document.addEventListener('fullscreenchange', pinta); document.addEventListener('webkitfullscreenchange', pinta);
		pinta();
		($('.cab') || document.body).appendChild(btnFS);
	}
	if (!movil) return {};
	const capa = document.createElement('div');
	capa.className = 'gira-movil'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-labelledby', 'gira-tit');
	capa.innerHTML = `<div class="gira-caja">
		<img class="gira-logo" src="img/logo.png" alt="INOKUO FORMACIÓN">
		<div class="gira-ico" aria-hidden="true"><svg viewBox="0 0 120 120"><path class="gira-flecha" d="M24,40 A44,44 0 0 1 88,22" fill="none" stroke="#F8CF3D" stroke-width="7" stroke-linecap="round"/><path class="gira-flecha" d="M80,12 L90,23 L76,30" fill="none" stroke="#F8CF3D" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g class="gira-tel"><rect x="40" y="30" width="40" height="70" rx="8" fill="#fff" stroke="#046342" stroke-width="6"/><circle cx="60" cy="90" r="3.5" fill="#046342"/></g></svg></div>
		<h2 id="gira-tit">Gira el móvil</h2>
		<p>Las actividades se ven mejor en horizontal: así podrás unir con flechas, arrastrar las fichas y ver los dibujos enteros.</p>
		<div class="gira-botones">${puedeFS ? '<button class="btn ama" type="button" data-a="fs">Pantalla completa en horizontal</button>' : ''}<button class="btn sec" type="button" data-a="seguir">Seguir en vertical</button></div>
	</div>`;
	document.body.appendChild(capa);
	const pinta = () => { capa.hidden = !enJuego || !mqV.matches || descartado(); document.body.classList.toggle('con-gira', !capa.hidden); };
	capa.querySelector('[data-a="seguir"]').onclick = () => { try { sessionStorage.setItem(KEY, location.hash); } catch (e) {} pinta(); };
	const fs = capa.querySelector('[data-a="fs"]'); if (fs) fs.onclick = () => pantallaCompleta();
	(mqV.addEventListener ? mqV.addEventListener('change', pinta) : mqV.addListener(pinta));
	pinta();
	return {pinta};
})();


// ---------- reseña en Google ----------
const RESENA_URL = 'https://www.google.com/maps/place/INOKUO+Formaci%C3%B3n+y+Consultoria+Agroalimentaria/@41.8507179,0.2940538,17z/data=!4m8!3m7!1s0x12a7759796af9b97:0x827ad40c18a1c4f!8m2!3d41.8507179!4d0.2940538!9m1!1b1!16s%2Fg%2F11j3rqfzy4';
function avisoResena() {
	let recien = false, visto = false;
	try { recien = sessionStorage.getItem('inokuo-games-recien-entrado') === '1'; sessionStorage.removeItem('inokuo-games-recien-entrado'); visto = localStorage.getItem('inokuo-games-resena') === '1'; } catch (e) {}
	if (!recien || visto || CURSO_FIJO) return;
	try { localStorage.setItem('inokuo-games-resena', '1'); } catch (e) {}
	setTimeout(() => abrirModal(`<div class="resena">${icoT('estrella') || ''}<div class="estrellas" aria-hidden="true">★★★★★</div><h2>¿Te gustan los juegos de INOKUO?</h2><p>Tu opinión nos ayuda mucho. ¿Nos dejas una reseña en Google? Solo te llevará un minuto.</p></div>`,
		[['Dejar una reseña en Google', () => window.open(RESENA_URL, '_blank', 'noopener')], ['Ahora no', null]]), 600);
}

ruta();
avisoResena();
})();
