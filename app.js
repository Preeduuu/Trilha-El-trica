/* VoltTrilha v7 - app.js */
(function () {
  const STORE_KEY = 'volttrilha_state_v1';
  const DATA = window.INITIAL_DATA || [];
  const LINKS = window.DEFAULT_LINKS || {};

  let state = { items: {}, xp: 0, streak: 0, lastDay: null, history: {}, theme: 'light' };
  let trilhaFilter = 'all';
  let listFilter = 'all';
  let searchQuery = '';
  let openCadeiras = {};
  let activeTopicId = null;
  let pomoSec = 25 * 60;
  let pomoInt = null;
  let Q_BANK = {};
  let suggestedIdx = 0;
  let currentSuggestedId = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) state = Object.assign(state, JSON.parse(raw));
    } catch (e) {}
    DATA.forEach(it => {
      if (!state.items[it.id]) {
        state.items[it.id] = {
          feitas: 0, done: false, pinned: false, nota: '', formula: '',
          link: LINKS[it.id] || '', lastDone: null, srsDays: 7
        };
      } else {
        if (!state.items[it.id].link && LINKS[it.id]) state.items[it.id].link = LINKS[it.id];
        if (!state.items[it.id].srsDays) state.items[it.id].srsDays = 7;
      }
    });
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
  }

  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(window._vtToast);
    window._vtToast = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  function vib() {
    if (navigator.vibrate) navigator.vibrate(15);
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function matchesSearch(it) {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return it.topico.toLowerCase().includes(q) || it.cadeira.toLowerCase().includes(q) || it.fase.toLowerCase().includes(q);
  }

  function recordActivity(q = 1) {
    const d = todayStr();
    state.history[d] = (state.history[d] || 0) + q;
    if (state.lastDay !== d) {
      const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      state.streak = (state.lastDay === y) ? state.streak + 1 : 1;
      state.lastDay = d;
    }
  }

  function isSrsDue(st) {
    if (!st.done || !st.lastDone) return false;
    const interval = st.srsDays || 7;
    const diff = (Date.now() - new Date(st.lastDone).getTime()) / 86400000;
    return diff >= interval;
  }

  function createTopicElement(it) {
    const st = state.items[it.id];
    const div = document.createElement('div');
    div.className = 'topic-item';

    const top = document.createElement('div');
    top.className = 'topic-top';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!st.done;
    cb.addEventListener('change', () => {
      st.done = !st.done;
      if (st.done) {
        st.lastDone = todayStr();
        state.xp += 25;
        recordActivity(1);
        vib();
      }
      save();
      renderAll();
    });

    const title = document.createElement('div');
    title.className = 'topic-title';
    title.textContent = it.topico;

    const badge = document.createElement('span');
    badge.className = 'badge' + (it.prio ? ' prio' : '');
    badge.textContent = it.prio ? 'Prio' : 'Base';

    top.append(cb, title, badge);
    div.appendChild(top);

    if (it.prereq) {
      const tip = document.createElement('div');
      tip.className = 'prereq-tip';
      tip.textContent = it.prereq;
      div.appendChild(tip);
    }

    const actions = document.createElement('div');
    actions.className = 'topic-actions';

    const count = document.createElement('div');
    count.className = 'muted';
    count.innerHTML = 'Questões: <b>' + st.feitas + '/' + it.meta + '</b>';

    const qBtns = document.createElement('div');
    qBtns.className = 'q-btns';

    const mkBtn = (label, cls, fn) => {
      const b = document.createElement('button');
      b.className = 'btn sm ' + (cls || '');
      b.textContent = label;
      b.addEventListener('click', fn);
      return b;
    };

    const addQ = (delta) => {
      st.feitas = Math.max(0, st.feitas + delta);
      if (delta > 0) {
        state.xp += delta * 5;
        recordActivity(delta);
        vib();
      }
      if (st.feitas >= it.meta && !st.done) {
        st.done = true;
        st.lastDone = todayStr();
        state.xp += 25;
        toast('Tópico concluído (+25 XP)');
      }
      save();
      renderAll();
    };

    qBtns.append(
      mkBtn('-1', 'secondary', () => addQ(-1)),
      mkBtn('+1', '', () => addQ(1)),
      mkBtn('+5', '', () => addQ(5)),
      mkBtn(st.pinned ? 'Fixado' : 'Fixar', 'secondary', () => {
        st.pinned = !st.pinned;
        toast(st.pinned ? 'Fixado no Hoje' : 'Removido do Hoje');
        save();
        renderAll();
      }),
      mkBtn('Abrir', 'secondary', () => openTopicModal(it.id))
    );

    actions.append(count, qBtns);
    div.appendChild(actions);
    return div;
  }

  function renderStats() {
    ['stat-streak', 'side-streak'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = state.streak;
    });
    ['stat-xp', 'side-xp'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = state.xp;
    });

    const doneCount = DATA.filter(i => state.items[i.id].done).length;
    const pct = Math.round((doneCount / DATA.length) * 100);
    document.getElementById('overall-pct').textContent = doneCount + '/' + DATA.length + ' (' + pct + '%)';
    document.getElementById('overall-bar').style.width = pct + '%';

    const totalQ = Object.values(state.history).reduce((a, b) => a + b, 0);
    const remQ = DATA.reduce((sum, it) => sum + Math.max(0, it.meta - state.items[it.id].feitas), 0);
    if (totalQ > 0) {
      const weekly = Math.max(5, Math.round(totalQ / Math.max(1, Object.keys(state.history).length) * 5));
      const weeks = Math.ceil(remQ / weekly);
      document.getElementById('eta-text').textContent = 'Restam ~' + remQ + ' questões (~' + weeks + ' semanas no ritmo de ' + weekly + '/sem).';
    } else {
      document.getElementById('eta-text').textContent = 'Resolva questões para calcular o ritmo estimado.';
    }

    const pinned = DATA.filter(i => state.items[i.id].pinned);
    const pEl = document.getElementById('pinned-list');
    pEl.innerHTML = '';
    if (!pinned.length) {
      pEl.textContent = 'Fixe tópicos na Trilha ou Lista para acompanhar aqui.';
    } else {
      pinned.forEach(it => pEl.appendChild(createTopicElement(it)));
    }

    const hm = document.getElementById('heatmap');
    let html = '';
    for (let w = 11; w >= 0; w--) {
      html += '<div class="hm-col">';
      for (let d = 6; d >= 0; d--) {
        const dt = new Date(Date.now() - (w * 7 + d) * 86400000).toISOString().slice(0, 10);
        const c = state.history[dt] || 0;
        const cls = c === 0 ? '' : c < 3 ? 'hm-1' : c < 8 ? 'hm-2' : 'hm-3';
        html += '<div class="hm-cell ' + cls + '" title="' + escHtml(dt) + ': ' + c + ' questões"></div>';
      }
      html += '</div>';
    }
    hm.innerHTML = html;
  }

  function renderTrilha() {
    const container = document.getElementById('trilha-container');
    container.innerHTML = '';
    const phases = [...new Set(DATA.map(i => i.fase))];
    let countVisible = 0;

    phases.forEach(fase => {
      const phaseItems = DATA.filter(i => i.fase === fase && matchesSearch(i));
      const cadeiras = [...new Set(phaseItems.map(i => i.cadeira))];
      const visibleCadeiras = cadeiras.filter(c => {
        const items = phaseItems.filter(x => x.cadeira === c);
        if (trilhaFilter === 'prio') return items.some(x => x.prio);
        if (trilhaFilter === 'srs') return items.some(x => isSrsDue(state.items[x.id]));
        return true;
      });
      if (!visibleCadeiras.length) return;
      countVisible++;

      const banner = document.createElement('div');
      banner.className = 'phase-banner';
      banner.innerHTML = '<h3>' + escHtml(fase) + '</h3><p>' + visibleCadeiras.length + ' módulos</p>';
      container.appendChild(banner);

      const grid = document.createElement('div');
      grid.className = 'path-grid';

      visibleCadeiras.forEach(cad => {
        const items = DATA.filter(x => x.cadeira === cad);
        const done = items.filter(x => state.items[x.id].done).length;
        const allDone = done === items.length;
        const srs = items.some(x => isSrsDue(state.items[x.id]));

        const btn = document.createElement('button');
        btn.className = 'node-card';
        btn.innerHTML =
          '<div class="node-ring ' + (allDone ? 'done' : '') + ' ' + (srs ? 'srs-due' : '') + '">' + done + '/' + items.length + '</div>' +
          '<div class="node-info"><div class="node-title">' + escHtml(cad) + '</div>' +
          '<div class="node-meta">' + (srs ? 'Revisão pendente' : allDone ? 'Concluído' : 'Em andamento') + '</div></div>';
        btn.addEventListener('click', () => openDrawer(cad));
        grid.appendChild(btn);
      });
      container.appendChild(grid);
    });

    if (!countVisible) {
      container.innerHTML = '<div class="muted" style="text-align:center; padding:24px;">Nenhum módulo encontrado.</div>';
    }
  }

  function openDrawer(cadeira) {
    document.getElementById('drawer-title').textContent = cadeira;
    const body = document.getElementById('drawer-body');
    body.innerHTML = '';
    DATA.filter(i => i.cadeira === cadeira).forEach(it => body.appendChild(createTopicElement(it)));
    document.getElementById('drawer-overlay').classList.remove('hidden');
  }

  function renderLista() {
    const container = document.getElementById('lista-container');
    container.innerHTML = '';
    const cadeiras = [...new Set(DATA.map(i => i.cadeira))];
    let countVisible = 0;

    cadeiras.forEach(cad => {
      let items = DATA.filter(i => i.cadeira === cad && matchesSearch(i));
      if (listFilter === 'prio') items = items.filter(i => i.prio);
      if (listFilter === 'pending') items = items.filter(i => !state.items[i.id].done);
      if (listFilter === 'done') items = items.filter(i => state.items[i.id].done);
      if (!items.length) return;
      countVisible++;

      const done = items.filter(i => state.items[i.id].done).length;
      const isOpen = !!openCadeiras[cad] || !!searchQuery;

      const hdr = document.createElement('button');
      hdr.className = 'accordion-header';
      hdr.innerHTML = '<span>' + escHtml(cad) + '</span><span class="muted">' + done + '/' + items.length + (isOpen ? ' -' : ' +') + '</span>';
      hdr.addEventListener('click', () => {
        openCadeiras[cad] = !openCadeiras[cad];
        renderLista();
      });
      container.appendChild(hdr);

      const listWrap = document.createElement('div');
      if (!isOpen) listWrap.className = 'hidden';
      items.forEach(it => listWrap.appendChild(createTopicElement(it)));
      container.appendChild(listWrap);
    });

    if (!countVisible) {
      container.innerHTML = '<div class="muted" style="text-align:center; padding:24px;">Nada encontrado neste filtro.</div>';
    }
  }

  function openTopicModal(id) {
    activeTopicId = id;
    const it = DATA.find(x => x.id === id);
    const st = state.items[id];
    document.getElementById('tm-title').textContent = it.topico;
    document.getElementById('tm-nota-input').value = st.nota || '';
    document.getElementById('tm-formula-input').value = st.formula || '';
    document.getElementById('tm-link-input').value = st.link || '';
    document.getElementById('topic-overlay').classList.remove('hidden');
  }

  function loadNextQuestion() {
    if (!activeTopicId) return;
    document.getElementById('q-dica').classList.add('hidden');
    document.getElementById('q-gabarito').classList.add('hidden');
    let q = null;
    const bankList = Q_BANK[activeTopicId] || [];
    const hasGen = window.VoltGerador && window.VoltGerador.hasGenerator(activeTopicId);
    if (hasGen && (Math.random() < 0.6 || !bankList.length)) {
      q = window.VoltGerador.generate(activeTopicId);
    } else if (bankList.length) {
      q = bankList[Math.floor(Math.random() * bankList.length)];
    } else if (hasGen) {
      q = window.VoltGerador.generate(activeTopicId);
    }
    if (!q) {
      document.getElementById('q-fonte').textContent = 'Sem questão cadastrada';
      document.getElementById('q-enunciado').textContent = 'Adicione este tópico no questoes.json.';
      document.getElementById('q-dica').textContent = '';
      document.getElementById('q-gabarito').textContent = '';
      return;
    }
    document.getElementById('q-fonte').textContent = q.fonte || 'VoltTrilha';
    document.getElementById('q-enunciado').textContent = q.enunciado;
    document.getElementById('q-dica').textContent = q.dica ? 'Dica: ' + q.dica : '';
    document.getElementById('q-gabarito').textContent = 'Gabarito: ' + q.gabarito;
  }

  function srsRate(level) {
    if (!activeTopicId) return;
    const st = state.items[activeTopicId];
    const cur = st.srsDays || 7;
    if (level === 'hard') st.srsDays = 1;
    else if (level === 'ok') st.srsDays = Math.min(30, Math.round(cur * 1.6));
    else st.srsDays = Math.min(90, Math.round(cur * 2.5));
    st.done = true;
    st.lastDone = todayStr();
    state.xp += 10;
    recordActivity(1);
    vib();
    save();
    renderAll();
    toast('Revisão agendada para ' + st.srsDays + ' dia(s)');
  }

  function updatePomoUI() {
    const m = String(Math.floor(pomoSec / 60)).padStart(2, '0');
    const s = String(pomoSec % 60).padStart(2, '0');
    document.getElementById('pomo-timer').textContent = m + ':' + s;
  }

  function switchTab(tab) {
    const titles = { hoje: 'Painel de Hoje', trilha: 'Trilha de Módulos', lista: 'Lista de Tópicos (' + DATA.length + ')' };
    document.getElementById('page-title').textContent = titles[tab] || 'VoltTrilha';
    ['hoje', 'trilha', 'lista'].forEach(t => {
      document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('.nav-btn, .side-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    renderAll();
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    save();
  }


  function getUnlockedSuggestions() {
    const unlocked = DATA.filter(it => {
      const st = state.items[it.id];
      if (!st) return false;
      const reqs = it.reqIds || [];
      const reqsOk = reqs.every(rid => state.items[rid] && state.items[rid].done);
      return (!st.done || isSrsDue(st)) && reqsOk;
    });
    unlocked.sort((a, b) => {
      const sa = isSrsDue(state.items[a.id]) ? 0 : 1;
      const sb = isSrsDue(state.items[b.id]) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      const pa = a.prio ? 0 : 1;
      const pb = b.prio ? 0 : 1;
      return pa - pb;
    });
    return unlocked;
  }

  function renderNextSuggestion() {
    const titleEl = document.getElementById('next-topic-title');
    const metaEl = document.getElementById('next-topic-meta');
    const badgeEl = document.getElementById('next-topic-badge');
    if (!titleEl || !metaEl || !badgeEl) return;

    const list = getUnlockedSuggestions();
    if (!list.length) {
      currentSuggestedId = null;
      titleEl.textContent = 'Tudo concluído por aqui!';
      metaEl.textContent = 'Você completou todos os tópicos destravados.';
      badgeEl.textContent = 'OK';
      badgeEl.className = 'badge';
      return;
    }
    const idx = suggestedIdx % list.length;
    const it = list[idx];
    const st = state.items[it.id];
    currentSuggestedId = it.id;

    titleEl.textContent = it.topico;
    metaEl.textContent = it.cadeira + ' • Questões: ' + st.feitas + '/' + it.meta + (list.length > 1 ? ' • ' + (idx + 1) + ' de ' + list.length + ' destravados' : '');
    if (isSrsDue(st)) {
      badgeEl.textContent = 'Revisão SRS';
      badgeEl.className = 'badge';
    } else if (it.prio) {
      badgeEl.textContent = 'Prioridade';
      badgeEl.className = 'badge prio';
    } else {
      badgeEl.textContent = 'Destravado';
      badgeEl.className = 'badge';
    }
  }

  function renderAll() {
    renderNextSuggestion();
    renderStats();
    renderTrilha();
    renderLista();
    const drawer = document.getElementById('drawer-overlay');
    if (!drawer.classList.contains('hidden')) {
      const title = document.getElementById('drawer-title').textContent;
      if (title !== 'Revisão Relâmpago (5m)') openDrawer(title);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    load();
    renderAll();

    fetch('./questoes.json').then(r => r.json()).then(d => { Q_BANK = d; }).catch(() => {});

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }


    const bNextOpen = document.getElementById('btn-next-open');
    if (bNextOpen) bNextOpen.addEventListener('click', () => {
      if (currentSuggestedId) openTopicModal(currentSuggestedId);
    });
    const bNextSkip = document.getElementById('btn-next-skip');
    if (bNextSkip) bNextSkip.addEventListener('click', () => {
      suggestedIdx++;
      renderNextSuggestion();
    });
    const bNextKnow = document.getElementById('btn-next-know');
    if (bNextKnow) bNextKnow.addEventListener('click', () => {
      if (!currentSuggestedId) return;
      const st = state.items[currentSuggestedId];
      st.done = true;
      st.lastDone = todayStr();
      state.xp += 15;
      recordActivity(1);
      save();
      toast('Marcado como dominado! Novos tópicos destravados.');
      suggestedIdx = 0;
      renderAll();
    });

    document.getElementById('btn-theme').addEventListener('click', toggleTheme);
    const sideTheme = document.getElementById('btn-theme-side');
    if (sideTheme) sideTheme.addEventListener('click', toggleTheme);

    document.querySelectorAll('.nav-btn, .side-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    const searchInput = document.getElementById('global-search');
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      if (searchQuery && !document.getElementById('tab-hoje').classList.contains('hidden')) {
        switchTab('lista');
      } else {
        renderAll();
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
      }
    });

    document.getElementById('pomo-toggle').addEventListener('click', () => {
      if (pomoInt) {
        clearInterval(pomoInt);
        pomoInt = null;
        document.getElementById('pomo-toggle').textContent = 'Iniciar';
      } else {
        document.getElementById('pomo-toggle').textContent = 'Pausar';
        pomoInt = setInterval(() => {
          pomoSec--;
          if (pomoSec <= 0) {
            clearInterval(pomoInt);
            pomoInt = null;
            pomoSec = 0;
            toast('Tempo encerrado');
            vib();
            document.getElementById('pomo-toggle').textContent = 'Iniciar';
          }
          updatePomoUI();
        }, 1000);
      }
    });

    document.getElementById('pomo-25').addEventListener('click', () => {
      if (pomoInt) { clearInterval(pomoInt); pomoInt = null; }
      pomoSec = 25 * 60;
      document.getElementById('pomo-mode').textContent = 'Foco (25m)';
      document.getElementById('pomo-toggle').textContent = 'Iniciar';
      updatePomoUI();
    });

    document.getElementById('pomo-5').addEventListener('click', () => {
      if (pomoInt) { clearInterval(pomoInt); pomoInt = null; }
      pomoSec = 5 * 60;
      document.getElementById('pomo-mode').textContent = 'Pausa (5m)';
      document.getElementById('pomo-toggle').textContent = 'Iniciar';
      updatePomoUI();
    });

    document.getElementById('btn-flash').addEventListener('click', () => {
      const pool = DATA.filter(i => state.items[i.id].done || isSrsDue(state.items[i.id]));
      const src = pool.length ? pool : DATA;
      const picks = [...src].sort(() => Math.random() - 0.5).slice(0, 3);
      document.getElementById('drawer-title').textContent = 'Revisão Relâmpago (5m)';
      const body = document.getElementById('drawer-body');
      body.innerHTML = '';
      picks.forEach(it => body.appendChild(createTopicElement(it)));
      document.getElementById('drawer-overlay').classList.remove('hidden');
    });

    document.querySelectorAll('#trilha-filters .chip').forEach(ch => {
      ch.addEventListener('click', () => {
        trilhaFilter = ch.dataset.filter;
        document.querySelectorAll('#trilha-filters .chip').forEach(c => c.classList.remove('active'));
        ch.classList.add('active');
        renderTrilha();
      });
    });

    document.querySelectorAll('#lista-filters .chip').forEach(ch => {
      ch.addEventListener('click', () => {
        listFilter = ch.dataset.filter;
        document.querySelectorAll('#lista-filters .chip').forEach(c => c.classList.remove('active'));
        ch.classList.add('active');
        renderLista();
      });
    });

    document.getElementById('drawer-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'drawer-overlay') e.currentTarget.classList.add('hidden');
    });
    document.getElementById('drawer-close').addEventListener('click', () => {
      document.getElementById('drawer-overlay').classList.add('hidden');
    });

    document.getElementById('topic-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'topic-overlay') { e.currentTarget.classList.add('hidden'); activeTopicId = null; }
    });
    document.getElementById('tm-close').addEventListener('click', () => {
      document.getElementById('topic-overlay').classList.add('hidden');
      activeTopicId = null;
    });

    document.querySelectorAll('#tm-tabs .chip').forEach(ch => {
      ch.addEventListener('click', () => {
        const tab = ch.dataset.tmtab;
        document.querySelectorAll('#tm-tabs .chip').forEach(c => c.classList.remove('active'));
        ch.classList.add('active');
        ['nota', 'formula', 'questao', 'link'].forEach(t => {
          document.getElementById('tm-' + t).classList.toggle('hidden', t !== tab);
        });
        if (tab === 'questao') loadNextQuestion();
      });
    });

    document.querySelectorAll('[data-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById('tm-nota-input');
        el.value = (el.value ? el.value + '\n' : '') + btn.dataset.tag;
        el.focus();
      });
    });

    document.getElementById('btn-q-dica').addEventListener('click', () => document.getElementById('q-dica').classList.toggle('hidden'));
    document.getElementById('btn-q-gab').addEventListener('click', () => document.getElementById('q-gabarito').classList.toggle('hidden'));
    document.getElementById('btn-q-next').addEventListener('click', loadNextQuestion);

    document.getElementById('btn-open-link').addEventListener('click', () => {
      const u = document.getElementById('tm-link-input').value.trim();
      if (u) window.open(u, '_blank');
    });

    document.querySelectorAll('[data-srs]').forEach(btn => {
      btn.addEventListener('click', () => srsRate(btn.dataset.srs));
    });

    document.getElementById('btn-tm-save').addEventListener('click', () => {
      if (!activeTopicId) return;
      const st = state.items[activeTopicId];
      st.nota = document.getElementById('tm-nota-input').value;
      st.formula = document.getElementById('tm-formula-input').value;
      st.link = document.getElementById('tm-link-input').value.trim();
      save();
      document.getElementById('topic-overlay').classList.add('hidden');
      activeTopicId = null;
      toast('Salvo');
    });

    document.getElementById('btn-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'volttrilha_backup.json';
      a.click();
      toast('Backup exportado');
    });

    document.getElementById('input-import').addEventListener('change', (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          if (!parsed || typeof parsed !== 'object' || !parsed.items) throw new Error('Schema inválido');
          state = Object.assign(state, parsed);
          save();
          renderAll();
          toast('Backup restaurado');
        } catch (err) {
          toast('Arquivo inválido');
        }
      };
      r.readAsText(f);
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      if (!confirm('Zerar todo o progresso?')) return;
      localStorage.removeItem(STORE_KEY);
      state = { items: {}, xp: 0, streak: 0, lastDay: null, history: {}, theme: state.theme };
      load();
      renderAll();
      toast('Progresso zerado');
    });
  });
})();
