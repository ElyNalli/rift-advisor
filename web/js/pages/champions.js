/** Listagem de campeões com pesquisa, filtro por classe e paginação. */
import { initPublic } from '../core/layout.js';
import { t, fmt } from '../core/i18n.js';
import { api, qs, friendlyError } from '../core/api.js';
import { $, esc, imgHtml, loadingHtml, errorHtml, emptyHtml, debounce } from '../core/ui.js';
import { renderPager } from '../core/pager.js';

await initPublic();

const TAGS = ['Assassin', 'Fighter', 'Mage', 'Marksman', 'Support', 'Tank'];
const params = new URLSearchParams(location.search);
const state = { q: params.get('q') || '', tag: params.get('tag') || '', page: +params.get('page') || 1 };

function fillTags() {
  const sel = $('#f-tag');
  sel.innerHTML = `<option value="">${esc(t('champions.allClasses'))}</option>` + TAGS.map((tag) => `<option value="${tag}">${esc(t(`tags.${tag}`))}</option>`).join('');
  sel.value = state.tag;
}
$('#f-q').value = state.q;
fillTags();

async function load() {
  const list = $('#champ-list');
  list.innerHTML = loadingHtml();
  history.replaceState(null, '', `campeoes.html${qs({ q: state.q, tag: state.tag, page: state.page > 1 ? state.page : '' })}`);
  try {
    const res = await api.get(`/lol/campeoes${qs({ q: state.q, tag: state.tag, page: state.page, limit: 40 })}`);
    $('#result-count').textContent = t('champions.count', { count: fmt.number(res.pagination.total), patch: res.patch.version });
    list.innerHTML = res.data.length ? res.data.map((c) => `
      <a class="champ-card" href="analise.html?campeao=${encodeURIComponent(c.id)}" title="${esc(c.title || '')}">
        <span class="portrait">${imgHtml(c.image?.square, c.name)}${c.curated ? `<span class="star" title="${esc(t('champions.curated'))}">★</span>` : ''}</span>
        <span class="name">${esc(c.name)}</span>
        <span class="muted small">${c.tags.map((tg) => esc(t(`tags.${tg}`))).join(' · ')}</span>
      </a>`).join('') : emptyHtml(t('common.noResults'));
    renderPager($('#pager'), res.pagination, (p) => { state.page = p; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  } catch (err) {
    list.innerHTML = errorHtml(friendlyError(err));
    list.querySelector('[data-retry]')?.addEventListener('click', load);
  }
}

$('#f-q').addEventListener('input', debounce(() => { state.q = $('#f-q').value.trim(); state.page = 1; load(); }, 300));
$('#f-tag').addEventListener('change', () => { state.tag = $('#f-tag').value; state.page = 1; load(); });
$('#filters').addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('langchange', () => { fillTags(); load(); });
load();
