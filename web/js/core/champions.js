/** Lista de campeões (cache por idioma) e componente de autocompletar. */
import { api } from './api.js';
import { getLang, t } from './i18n.js';
import { esc, imgHtml } from './ui.js';

const memory = {};
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export async function getChampions() {
  const lang = getLang();
  if (memory[lang]) return memory[lang];
  const key = `ra.champs.${lang}`;
  try {
    const cached = JSON.parse(sessionStorage.getItem(key));
    if (cached && Date.now() - cached.at < 3600e3) { memory[lang] = cached.data; return cached.data; }
  } catch { /* sem cache */ }
  const res = await api.get('/lol/campeoes?limit=200');
  memory[lang] = res.data;
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data: res.data })); } catch { /* cota cheia */ }
  return res.data;
}

export async function findChampion(id) {
  const list = await getChampions();
  return list.find((c) => c.id.toLowerCase() === String(id).toLowerCase()) || null;
}

export function searchChampions(list, q, exclude = []) {
  const n = norm(q);
  if (!n) return [];
  return list.filter((c) => !exclude.includes(c.id) && (norm(c.name).includes(n) || norm(c.id).includes(n)))
    .sort((a, b) => norm(a.name).indexOf(n) - norm(b.name).indexOf(n))
    .slice(0, 8);
}

/**
 * Autocompletar acessível (teclado: ↑ ↓ Enter Esc).
 * onSelect(champion) é chamado ao escolher.
 */
export function attachAutocomplete(input, { onSelect, exclude = () => [] }) {
  const list = document.createElement('ul');
  list.className = 'autocomplete hidden';
  list.id = `${input.id || 'ac'}-list`;
  list.setAttribute('role', 'listbox');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  input.autocomplete = 'off';
  input.parentElement.append(list);
  let results = [];
  let active = -1;

  const close = () => { list.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); active = -1; };
  const render = () => {
    if (!results.length) {
      list.innerHTML = input.value.trim() ? `<li aria-disabled="true">${esc(t('common.noResults'))}</li>` : '';
    } else {
      list.innerHTML = results.map((c, i) => `<li role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="${i === active}">
        ${imgHtml(c.image?.square, c.name)}<span>${esc(c.name)} <small>${esc(c.title || '')}</small></span></li>`).join('');
    }
    list.classList.toggle('hidden', !list.innerHTML);
    input.setAttribute('aria-expanded', String(!list.classList.contains('hidden')));
    if (active >= 0) input.setAttribute('aria-activedescendant', `${list.id}-${active}`); else input.removeAttribute('aria-activedescendant');
  };
  const choose = (i) => { const c = results[i]; if (!c) return; close(); input.value = ''; onSelect(c); };

  input.addEventListener('input', async () => {
    try { results = searchChampions(await getChampions(), input.value, exclude()); } catch { results = []; }
    active = results.length ? 0 : -1;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(results.length - 1, active + 1); render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') close();
  });
  list.addEventListener('mousedown', (e) => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); choose(+li.dataset.i); } });
  input.addEventListener('blur', () => setTimeout(close, 150));
}
