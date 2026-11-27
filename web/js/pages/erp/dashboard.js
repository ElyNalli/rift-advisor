/** Painel inicial do ERP: indicadores simples e gráficos em CSS. */
import { initErp } from '../../core/layout.js';
import { t, fmt } from '../../core/i18n.js';
import * as auth from '../../core/auth.js';
import { api, friendlyError } from '../../core/api.js';
import { getChampions } from '../../core/champions.js';
import { $, esc, imgHtml, loadingHtml, errorHtml, emptyHtml } from '../../core/ui.js';

if (await initErp(['admin', 'editor', 'financeiro'])) {
  async function load() {
    $('#welcome').textContent = t('erp.dashboard.welcome', { name: auth.user().nome.split(' ')[0], date: fmt.dateLong(new Date()) });
    $('#kpis').innerHTML = loadingHtml();
    try {
      const d = await api.get('/erp/dashboard');
      const kpi = (label, value) => `<div class="kpi"><div class="label">${esc(t(label))}</div><div class="value">${esc(value)}</div></div>`;
      $('#kpis').innerHTML = [
        kpi('erp.dashboard.kpiPlayers', fmt.number(d.jogadores)),
        kpi('erp.dashboard.kpiSaved', fmt.number(d.buildsSalvas)),
        kpi('erp.dashboard.kpiSkinsSold', fmt.number(d.skinsVendidasMes)),
        kpi('erp.dashboard.kpiSalesMonth', fmt.currency(d.vendasMes.total)),
        kpi('erp.dashboard.kpiReceivable', fmt.currency(d.receber)),
        kpi('erp.dashboard.kpiPayable', fmt.currency(d.pagar)),
      ].join('');

      const maxSale = Math.max(1, ...d.vendasPorDia.map((v) => v.total));
      $('#sales-chart').innerHTML = d.vendasPorDia.length
        ? `<div class="col-chart" role="img" aria-label="${esc(t('erp.dashboard.sales30'))}">${d.vendasPorDia.map((v) =>
          `<span class="col" style="height:${(v.total / maxSale) * 100}%" title="${esc(fmt.date(v.dia))}: ${esc(fmt.currency(v.total))}"></span>`).join('')}</div>
          <p class="small muted mt-1">${esc(t('erp.dashboard.salesCount', { count: fmt.number(d.vendasMes.n) }))} · ${esc(t('erp.dashboard.overdue', { count: fmt.number(d.contasAtrasadas) }))}</p>`
        : emptyHtml(t('common.noResults'));

      const maxElo = Math.max(1, ...d.jogadoresPorElo.map((e) => e.total));
      $('#elo-chart').innerHTML = `<div class="bars">${d.jogadoresPorElo.map((e) => `<div class="bar-row"><span>${esc(t(`elos.${e.elo}`))}</span>
        <span class="track"><span class="fill" style="display:block;width:${(e.total / maxElo) * 100}%"></span></span><span>${fmt.number(e.total)}</span></div>`).join('')}</div>`;

      const champs = await getChampions().catch(() => []);
      $('#top-champs').innerHTML = d.topCampeoes.length ? `<ul class="tips">${d.topCampeoes.map((c) => {
        const info = champs.find((x) => x.id === c.id) || { name: c.id };
        return `<li style="display:flex;align-items:center;gap:.6rem">${imgHtml(info.image?.square, info.name, '')}<span>${esc(info.name)} — ${esc(t('erp.dashboard.timesSaved', { count: fmt.number(c.total) }))}</span></li>`;
      }).join('')}</ul>` : emptyHtml(t('common.noResults'));
      $('#top-champs').querySelectorAll('img').forEach((i) => { i.style.width = '2rem'; i.style.height = '2rem'; });

      const skinImg = (s) => `<span style="width:2rem;height:2.7rem;flex:none;overflow:hidden;border:1px solid var(--gold-dark)"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${encodeURIComponent(s.campeaoId)}_${s.skinNum}.jpg" alt="" style="width:100%;height:100%;object-fit:cover" data-fallback="${esc(s.nome.slice(0, 2))}"></span>`;
      $('#top-skins').innerHTML = d.topSkins.length ? `<ul class="tips">${d.topSkins.map((s) => `<li style="display:flex;align-items:center;gap:.6rem">${skinImg(s)}
        <span>${esc(s.nome)} — <strong class="gold">${esc(t('erp.dashboard.unitsSold', { count: fmt.number(s.total) }))}</strong></span></li>`).join('')}</ul>` : emptyHtml(t('common.noResults'));
      $('#low-stock').innerHTML = `<ul class="tips">${d.estoqueBaixoLista.map((s) => `<li style="display:flex;align-items:center;gap:.6rem">${skinImg(s)}
        <span>${esc(s.nome)} — <span class="${s.estoque <= 3 ? 'badge badge-danger' : 'gold'}">${esc(t('erp.dashboard.inStock', { count: fmt.number(s.estoque) }))}</span></span></li>`).join('')}</ul>`;
      $('#last-logs').innerHTML = `<ul class="tips">${d.ultimosLogs.map((l) => `<li><strong class="gold">${esc(t(`logActions.${l.acao}`))}</strong>
        ${l.entidade ? esc(t(`entities.${l.entidade}`)) : ''} — ${esc(l.usuario || t('common.anonymous'))} <span class="muted small">${esc(fmt.dateTime(l.data))}</span></li>`).join('')}</ul>`;
    } catch (err) {
      $('#kpis').innerHTML = errorHtml(friendlyError(err));
      $('#kpis [data-retry]')?.addEventListener('click', load);
    }
  }
  load();
  document.addEventListener('langchange', load);
}
