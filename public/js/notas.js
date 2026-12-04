document.addEventListener('DOMContentLoaded', () => {
  const inputBusca = document.getElementById('campo-busca-nf');
  const btnBuscar = document.getElementById('btn-buscar-nf');
  const btnLimpar = document.getElementById('btn-limpar-nf');
  const tbody = document.getElementById('tabela-notas');

  function slugStatus(status) {
    return String(status || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-');
  }

  async function carregarNotas(termo = '') {
    tbody.innerHTML = '<tr><td colspan="7">Consultando banco de dados...</td></tr>';
    try {
      const url = termo
        ? `/api/notas-fiscais?busca=${encodeURIComponent(termo)}`
        : '/api/notas-fiscais';
      const res = await fetch(url);
      const notas = await res.json();

      if (!Array.isArray(notas) || notas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">Nenhuma nota fiscal encontrada para o filtro informado.</td></tr>';
        return;
      }

      tbody.innerHTML = notas
        .map((n) => {
          const classeStatus = `status-${slugStatus(n.status_pagamento)}`;
          const valorFmt = Number(n.valor_total).toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });
          return `
            <tr>
              <td><strong>${n.numero_nota}</strong></td>
              <td>${n.estabelecimento}</td>
              <td>${n.cnpj_cliente}</td>
              <td>${n.servico_realizado}</td>
              <td>${n.data_emissao}</td>
              <td>R$ ${valorFmt}</td>
              <td><span class="status-pill ${classeStatus}">${n.status_pagamento}</span></td>
            </tr>
          `;
        })
        .join('');
    } catch {
      tbody.innerHTML = '<tr><td colspan="7">Erro ao consultar notas fiscais.</td></tr>';
    }
  }

  btnBuscar?.addEventListener('click', () => carregarNotas(inputBusca.value));
  btnLimpar?.addEventListener('click', () => {
    inputBusca.value = '';
    carregarNotas('');
  });
  inputBusca?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') carregarNotas(inputBusca.value);
  });

  carregarNotas();
});