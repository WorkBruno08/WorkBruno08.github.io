// marca.js — 3.4: o nome e o logótipo do Portal (escolhidos em Definições → Aspeto).
// O logótipo desenha-se aqui (SVG); o ícone do Portal instalado e o manifest são gerados e guardados na cache "marca",
// que o service worker serve no lugar dos ficheiros de origem.
export const V = '3.4';

export const FORMAS = [
  { id: 'arco', nome: 'Arco' },
  { id: 'grelha', nome: 'Grelha' },
  { id: 'letra', nome: 'Letra' },
  { id: 'anel', nome: 'Anel' },
];
export const PALETAS = [
  { id: 'tema', nome: 'Do tema' },
  { id: 'tinta', nome: 'Azul-tinta e coral', fundo: '#1c2541', traco: '#ffffff', ponto: '#ff7a59' },
  { id: 'grafite', nome: 'Grafite e lima', fundo: '#1f2328', traco: '#f4f4f2', ponto: '#b9e769' },
  { id: 'violeta', nome: 'Violeta e pêssego', fundo: '#3b2f8f', traco: '#ffffff', ponto: '#ffb38a' },
  { id: 'claro', nome: 'Claro e azul', fundo: '#eef1fb', traco: '#2c4bd1', ponto: '#ff7a59', borda: '#d6dcf0' },
  { id: 'verde', nome: 'Verde e âmbar', fundo: '#1f4f4b', traco: '#f3e7c9', ponto: '#e8a33d' },
];
// "Do tema": as cores do logótipo acompanham o tema deste aparelho
const DO_TEMA = { original: 'tinta', grafite: 'grafite', claro: 'claro', escuro: { fundo: '#0b0b0b', traco: '#f2f2f2', ponto: '#9db2ff', borda: '#262626' } };
export const PADRAO = { nome: '', forma: 'arco', cores: 'grafite', em: 0 };

export function cores(id, tema) {
  if (id === 'tema') { const t = DO_TEMA[tema] || DO_TEMA.original; return typeof t === 'string' ? PALETAS.find(p => p.id === t) : t; }
  return PALETAS.find(p => p.id === id) || PALETAS.find(p => p.id === 'grafite');
}
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

// O logótipo em SVG (64×64). "letra" usa a primeira letra do nome (P tem o desenho próprio).
export function svg({ forma, cores: c, nome }, { cheio = false } = {}) {
  const fundo = cheio
    ? `<rect width="64" height="64" fill="${c.fundo}"/>`
    : `<rect x=".5" y=".5" width="63" height="63" rx="16" fill="${c.fundo}"${c.borda ? ` stroke="${c.borda}" stroke-width="1"` : ''}/>`;
  let d = '';
  if (forma === 'grelha') {
    d = `<rect x="16" y="16" width="14" height="14" rx="4" fill="${c.traco}"/><rect x="34" y="16" width="14" height="14" rx="7" fill="${c.ponto}"/>`
      + `<rect x="16" y="34" width="14" height="14" rx="4" fill="${c.traco}"/><rect x="34" y="34" width="14" height="14" rx="4" fill="${c.traco}"/>`;
  } else if (forma === 'anel') {
    d = `<path d="M43.3 20.7A16 16 0 1 0 48 32" fill="none" stroke="${c.traco}" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="32" r="5" fill="${c.ponto}"/>`;
  } else if (forma === 'letra') {
    const l = (String(nome || 'Portal').trim().match(/[A-Za-zÀ-ÿ0-9]/) || ['P'])[0].toUpperCase();
    d = l === 'P'
      ? `<path d="M23 49V15h11a11 11 0 0 1 0 22H23" fill="none" stroke="${c.traco}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="34" cy="26" r="3.6" fill="${c.ponto}"/>`
      : `<text x="30" y="45" text-anchor="middle" font-family="Inter,'Segoe UI',Roboto,Arial,sans-serif" font-weight="800" font-size="34" fill="${c.traco}">${esc(l)}</text><circle cx="48" cy="45" r="3.6" fill="${c.ponto}"/>`;
  } else {
    d = `<path d="M21 47V29.5a11 11 0 0 1 22 0V47" fill="none" stroke="${c.traco}" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="39.5" r="4" fill="${c.ponto}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${fundo}${d}</svg>`;
}
export const dataURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

export function lerLocal() {
  try { return { ...PADRAO, ...(JSON.parse(localStorage.getItem('portal:marca') || 'null') || {}) }; } catch (e) { return { ...PADRAO }; }
}
export function guardarLocal(m) { try { localStorage.setItem('portal:marca', JSON.stringify(m)); } catch (e) {} }

// Põe o nome e o logótipo em todo o lado (título, topo, ecrã do PIN, ícone do separador)
export function aplicar(m, tema, nomeBase) {
  const nome = (m.nome || nomeBase || 'Portal').slice(0, 30);
  const url = dataURL(svg({ forma: m.forma, cores: cores(m.cores, tema), nome }));
  document.title = nome;
  for (const el of document.querySelectorAll('.marca span, #ecra-bloqueio h1')) el.textContent = nome;
  for (const img of document.querySelectorAll('img.logo, img.logo-grande, .marca img')) img.src = url;
  const ic = document.querySelector('link[rel=icon]'); if (ic) { ic.href = url; ic.type = 'image/svg+xml'; }
  return nome;
}

// O Portal instalado: ícones PNG e manifest com o nome, guardados para o service worker os servir
async function png(svgTexto, lado, cheio, fundo) {
  const img = new Image(); img.src = dataURL(svgTexto);
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = cv.height = lado;
  const ctx = cv.getContext('2d');
  if (cheio) { ctx.fillStyle = fundo; ctx.fillRect(0, 0, lado, lado); const m = lado * 0.1; ctx.drawImage(img, m, m, lado - 2 * m, lado - 2 * m); }
  else ctx.drawImage(img, 0, 0, lado, lado);
  return new Promise(res => cv.toBlob(res, 'image/png'));
}
export async function gerarIcones(m, tema, nomeBase) {
  const nome = (m.nome || nomeBase || 'Portal').slice(0, 30);
  const c = cores(m.cores, tema);
  const s = svg({ forma: m.forma, cores: c, nome }), sCheio = svg({ forma: m.forma, cores: c, nome }, { cheio: true });
  const cache = await caches.open('marca');
  const resp = (b, tipo) => new Response(b, { headers: { 'Content-Type': tipo } });
  await cache.put('/icons/favicon.svg', resp(s, 'image/svg+xml'));
  await cache.put('/icons/icon-192.png', resp(await png(s, 192), 'image/png'));
  await cache.put('/icons/icon-512.png', resp(await png(s, 512), 'image/png'));
  await cache.put('/icons/maskable-512.png', resp(await png(sCheio, 512, true, c.fundo), 'image/png'));
  let base = {};
  try { base = await (await fetch('/manifest.webmanifest', { cache: 'no-store' })).json(); } catch (e) {}
  const man = { ...base, name: nome, short_name: nome.length > 12 ? nome.split(/\s+/).pop().slice(0, 12) : nome };
  await cache.put('/manifest.webmanifest', resp(JSON.stringify(man, null, 2), 'application/manifest+json'));
}
