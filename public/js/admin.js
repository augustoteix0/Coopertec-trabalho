document.addEventListener('DOMContentLoaded', () => {
  const ADM_EMAIL = '200232026@gmail.com';
  const ADM_SENHA = 'eniac123';
  const AUTH_KEY = 'coopertec_adm_logado';

  const loginSection = document.getElementById('adm-login-section');
  const dashboardContent = document.getElementById('adm-dashboard-content');
  const formLogin = document.getElementById('form-login-adm');
  const loginError = document.getElementById('login-error');
  const btnSair = document.getElementById('btn-sair-adm');

  const tbodyChamados = document.getElementById('tabela-chamados');
  const filtroBusca = document.getElementById('filtro-busca');
  const filtroStatus = document.getElementById('filtro-status');
  const btnAtualizar = document.getElementById('btn-atualizar-painel');
  const feedbackChamados = document.getElementById('admin-feedback');
  const graficoContainer = document.getElementById('grafico-status-container');

  const formNovaNf = document.getElementById('form-nova-nf');
  const tabelaNotasAdm = document.getElementById('tabela-notas-adm');
  const nfFeedback = document.getElementById('nf-adm-feedback');

  let todosChamados = [];
  let painelInicializado = false;

  function slugStatus(status) {
    return String(status || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-');
  }

  function mostrarErroLogin(msg) {
    if (!loginError) return;
    loginError.className = 'alert error';
    loginError.textContent = msg;
  }

  function limparErroLogin() {
    if (!loginError) return;
    loginError.className = 'alert';
    loginError.textContent = '';
  }

  function mostrarFeedback(el, tipo, msg) {
    if (!el) return;
    el.className = `alert ${tipo}`;
    el.textContent = msg;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.className = 'alert';
      el.textContent = '';
    }, 4000);
  }

  function abrirDashboard() {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardContent) dashboardContent.style.display = 'block';
    if (!painelInicializado) {
      painelInicializado = true;
      carregarTudo();
    }
  }

  function fecharDashboard() {
    sessionStorage.removeItem(AUTH_KEY);
    painelInicializado = false;
    if (dashboardContent) dashboardContent.style.display = 'none';
    if (loginSection) loginSection.style.display = 'block';
    formLogin?.reset();
    limparErroLogin();
  }

  formLogin?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailDigitado = (document.getElementById('adm-email')?.value || '').trim().toLowerCase();
    const senhaDigitada = document.getElementById('adm-senha')?.value || '';

    if (emailDigitado === ADM_EMAIL.toLowerCase() && senhaDigitada === ADM_SENHA) {
      sessionStorage.setItem(AUTH_KEY, '1');
      limparErroLogin();
      abrirDashboard();
    } else {
      mostrarErroLogin('E-mail ou senha inválidos. Tente novamente.');
    }
  });

  btnSair?.addEventListener('click', fecharDashboard);

  function atualizarMetricasEGrafico(lista) {
    const total = lista.length;
    const pendentes = lista.filter((c) => c.status === 'Pendente').length;
    const andamento = lista.filter((c) => c.status === 'Em Atendimento').length;
    const concluidos = lista.filter((c) => c.status === 'Concluído').length;

    const urgentes = lista.filter((c) => {
      const u = String(c.urgencia || '').toLowerCase();
      return u.includes('emergência') || u.includes('alta');
    }).length;

    const guarulhos = lista.filter((c) =>
      String(c.cidade || '').toLowerCase().includes('guarulhos')
    ).length;

    const sp = lista.filter((c) =>
      String(c.cidade || '').toLowerCase().includes('são paulo')
    ).length;

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setText('kpi-total', total);
    setText('kpi-pendente', pendentes);
    setText('kpi-andamento', andamento);
    setText('kpi-concluido', concluidos);
    setText('metric-urgentes', urgentes);
    setText('metric-guarulhos', guarulhos);
    setText('metric-sp', sp);

    renderizarGraficoSVG([
      { label: 'Pendente', valor: pendentes, cor: '#f59e0b' },
      { label: 'Em Atendimento', valor: andamento, cor: '#2f80ed' },
      { label: 'Concluído', valor: concluidos, cor: '#22b14c' }
    ]);
  }

  function renderizarGraficoSVG(dados) {
    if (!graficoContainer) return;

    const maxVal = Math.max(1, ...dados.map((d) => d.valor));
    const width = 460;
    const height = 210;
    const baseY = 160;
    const barWidth = 78;
    const gap = 58;
    const startX = 56;

    const barrasSVG = dados
      .map((item, idx) => {
        const alturaMax = 115;
        const barHeight = Math.round((item.valor / maxVal) * alturaMax);
        const x = startX + idx * (barWidth + gap);
        const y = baseY - barHeight;

        return `
          <g>
            <text x="${x + barWidth / 2}" y="${Math.max(18, y - 8)}" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="700">
              ${item.valor}
            </text>
            <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="8" fill="${item.cor}" />
            <text x="${x + barWidth / 2}" y="${baseY + 22}" text-anchor="middle" fill="#475569" font-size="12" font-weight="600">
              ${item.label}
            </text>
          </g>
        `;
      })
      .join('');

    graficoContainer.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="svg-bar-chart" role="img" aria-label="Gráfico de chamados por status">
        <line x1="30" y1="${baseY}" x2="${width - 20}" y2="${baseY}" stroke="#cbd5e1" stroke-width="2" />
        ${barrasSVG}
      </svg>
    `;
  }

  function renderizarTabelaChamados() {
    if (!tbodyChamados) return;

    const termo = (filtroBusca?.value || '').trim().toLowerCase();
    const statusSel = filtroStatus?.value || 'TODOS';

    const filtrados = todosChamados.filter((c) => {
      const bateStatus = statusSel === 'TODOS' || c.status === statusSel;
      const texto = `${c.estabelecimento || ''} ${c.nome_responsavel || ''} ${c.cidade || ''} ${c.servico_nome || ''}`.toLowerCase();
      const bateTexto = !termo || texto.includes(termo);
      return bateStatus && bateTexto;
    });

    if (!filtrados.length) {
      tbodyChamados.innerHTML =
        '<tr><td colspan="7">Nenhum chamado encontrado com os filtros selecionados.</td></tr>';
      return;
    }

    tbodyChamados.innerHTML = filtrados
      .map((c) => {
        const statusAtual = c.status || 'Pendente';
        const classeStatus = `status-${slugStatus(statusAtual)}`;
        return `
          <tr data-chamado-id="${c.id}">
            <td><strong>#${c.id}</strong></td>
            <td>
              <strong>${c.estabelecimento}</strong><br />
              <small style="color:#64748b;">${c.nome_responsavel} • ${c.telefone}</small>
            </td>
            <td>${c.cidade}<br /><small style="color:#64748b;">${c.tipo_estabelecimento}</small></td>
            <td>${c.servico_nome || '-'}</td>
            <td>${c.urgencia}</td>
            <td>${c.descricao_problema}</td>
            <td>
              <span class="status-pill ${classeStatus}" style="margin-bottom:6px;">${statusAtual}</span><br />
              <select
                class="js-status-chamado"
                data-id="${c.id}"
                aria-label="Alterar status do chamado #${c.id}"
                style="padding:5px 8px;font-size:0.84rem;"
              >
                <option value="Pendente" ${statusAtual === 'Pendente' ? 'selected' : ''}>Pendente</option>
                <option value="Em Atendimento" ${statusAtual === 'Em Atendimento' ? 'selected' : ''}>Em Atendimento</option>
                <option value="Concluído" ${statusAtual === 'Concluído' ? 'selected' : ''}>Concluído</option>
              </select>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function carregarChamados() {
    if (!tbodyChamados) return;
    try {
      const res = await fetch('/api/orcamentos');
      const dados = await res.json();
      if (!res.ok) throw new Error(dados.erro || 'Erro ao buscar chamados.');
      todosChamados = Array.isArray(dados) ? dados : [];
      atualizarMetricasEGrafico(todosChamados);
      renderizarTabelaChamados();
    } catch (err) {
      tbodyChamados.innerHTML = `<tr><td colspan="7">${err.message || 'Erro ao carregar chamados.'}</td></tr>`;
    }
  }

  tbodyChamados?.addEventListener('change', async (e) => {
    const selectEl = e.target.closest('.js-status-chamado');
    if (!selectEl) return;

    const id = Number(selectEl.dataset.id);
    const novoStatus = selectEl.value;
    selectEl.disabled = true;

    try {
      const res = await fetch(`/api/orcamentos/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: novoStatus })
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        mostrarFeedback(feedbackChamados, 'error', data.erro || 'Falha ao atualizar status do chamado.');
        await carregarChamados();
        return;
      }

      mostrarFeedback(feedbackChamados, 'success', `Chamado #${id} atualizado para "${novoStatus}".`);
      await carregarChamados();
    } catch {
      mostrarFeedback(feedbackChamados, 'error', 'Erro de conexão ao atualizar status do chamado.');
      selectEl.disabled = false;
    }
  });

  async function carregarNotasAdm() {
    if (!tabelaNotasAdm) return;
    try {
      const res = await fetch('/api/notas-fiscais');
      const notas = await res.json();

      if (!res.ok) throw new Error(notas.erro || 'Erro ao carregar notas fiscais.');

      if (!Array.isArray(notas) || !notas.length) {
        tabelaNotasAdm.innerHTML =
          '<tr><td colspan="7">Nenhuma nota fiscal cadastrada no banco.</td></tr>';
        return;
      }

      tabelaNotasAdm.innerHTML = notas
        .map((n) => {
          const statusAtual = n.status_pagamento || 'Aguardando';
          const classeStatus = `status-${slugStatus(statusAtual)}`;
          const valorFmt = Number(n.valor_total).toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });

          return `
            <tr data-nota-id="${n.id}">
              <td><strong>${n.numero_nota}</strong></td>
              <td>${n.estabelecimento}</td>
              <td>${n.cnpj_cliente}</td>
              <td>${n.servico_realizado}</td>
              <td>${n.data_emissao}</td>
              <td>R$ ${valorFmt}</td>
              <td>
                <span class="status-pill ${classeStatus}" style="margin-bottom:6px;">${statusAtual}</span><br />
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <select
                    class="js-status-nota"
                    data-id="${n.id}"
                    aria-label="Status da nota ${n.numero_nota}"
                    style="padding:4px 6px;font-size:0.82rem;"
                  >
                    <option value="Aguardando" ${statusAtual === 'Aguardando' ? 'selected' : ''}>Aguardando</option>
                    <option value="Pago" ${statusAtual === 'Pago' ? 'selected' : ''}>Pago</option>
                  </select>
                  <button
                    type="button"
                    class="js-excluir-nota"
                    data-id="${n.id}"
                    data-numero="${n.numero_nota}"
                    style="padding:4px 8px;font-size:0.8rem;border:1px solid #fca5a5;background:#fee2e2;color:#b91c1c;border-radius:6px;cursor:pointer;"
                  >
                    Excluir
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');
    } catch (err) {
      tabelaNotasAdm.innerHTML = `<tr><td colspan="7">${err.message || 'Erro ao carregar notas fiscais.'}</td></tr>`;
    }
  }

  tabelaNotasAdm?.addEventListener('change', async (e) => {
    const selectEl = e.target.closest('.js-status-nota');
    if (!selectEl) return;

    const id = Number(selectEl.dataset.id);
    const novoStatus = selectEl.value;
    selectEl.disabled = true;

    try {
      const res = await fetch(`/api/notas-fiscais/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_pagamento: novoStatus })
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        mostrarFeedback(nfFeedback, 'error', data.erro || 'Não foi possível alterar o status da nota.');
        await carregarNotasAdm();
        return;
      }

      mostrarFeedback(nfFeedback, 'success', `Status da nota atualizado para "${novoStatus}".`);
      await carregarNotasAdm();
    } catch {
      mostrarFeedback(nfFeedback, 'error', 'Erro de conexão ao atualizar status da nota.');
      selectEl.disabled = false;
    }
  });

  tabelaNotasAdm?.addEventListener('click', async (e) => {
    const btnExcluir = e.target.closest('.js-excluir-nota');
    if (!btnExcluir) return;

    const id = Number(btnExcluir.dataset.id);
    const numero = btnExcluir.dataset.numero || `#${id}`;
    btnExcluir.disabled = true;

    try {
      const res = await fetch(`/api/notas-fiscais/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        mostrarFeedback(nfFeedback, 'error', data.erro || `Não foi possível excluir a nota ${numero}.`);
        btnExcluir.disabled = false;
        return;
      }

      mostrarFeedback(nfFeedback, 'success', `Nota fiscal ${numero} excluída com sucesso.`);
      await carregarNotasAdm();
    } catch {
      mostrarFeedback(nfFeedback, 'error', 'Erro de conexão ao excluir nota fiscal.');
      btnExcluir.disabled = false;
    }
  });

  formNovaNf?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      numero_nota: (document.getElementById('nf-numero')?.value || '').trim(),
      cnpj_cliente: (document.getElementById('nf-cnpj')?.value || '').trim(),
      estabelecimento: (document.getElementById('nf-estabelecimento')?.value || '').trim(),
      servico_realizado: (document.getElementById('nf-servico')?.value || '').trim(),
      valor_total: document.getElementById('nf-valor')?.value,
      data_emissao: document.getElementById('nf-data')?.value,
      status_pagamento: document.getElementById('nf-status')?.value || 'Aguardando'
    };

    if (
      !payload.numero_nota ||
      !payload.cnpj_cliente ||
      !payload.estabelecimento ||
      !payload.servico_realizado ||
      !payload.data_emissao ||
      Number(String(payload.valor_total).replace(',', '.')) <= 0
    ) {
      return mostrarFeedback(nfFeedback, 'error', 'Preencha todos os campos obrigatórios com um valor válido.');
    }

    try {
      const res = await fetch('/api/notas-fiscais', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return mostrarFeedback(nfFeedback, 'error', data.erro || 'Não foi possível cadastrar a nota fiscal.');
      }

      mostrarFeedback(nfFeedback, 'success', `${data.mensagem || 'Nota salva!'} (${payload.numero_nota.toUpperCase()})`);
      formNovaNf.reset();
      await carregarNotasAdm();
    } catch {
      mostrarFeedback(nfFeedback, 'error', 'Erro de conexão ao salvar nota fiscal.');
    }
  });

  function carregarTudo() {
    carregarChamados();
    carregarNotasAdm();
  }

  filtroBusca?.addEventListener('input', renderizarTabelaChamados);
  filtroStatus?.addEventListener('change', renderizarTabelaChamados);
  btnAtualizar?.addEventListener('click', carregarTudo);

  if (sessionStorage.getItem(AUTH_KEY) === '1') {
    abrirDashboard();
  }
});