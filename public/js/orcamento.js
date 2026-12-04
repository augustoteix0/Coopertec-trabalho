document.addEventListener('DOMContentLoaded', async () => {
  const selectServico = document.getElementById('servico_id');
  const form = document.getElementById('form-orcamento');
  const feedback = document.getElementById('feedback');

  const params = new URLSearchParams(window.location.search);
  const servicoPreSelecionado = params.get('servico');

  try {
    const res = await fetch('/api/servicos');
    const servicos = await res.json();
    selectServico.innerHTML =
      '<option value="">Selecione um serviço...</option>' +
      servicos
        .map(
          (s) =>
            `<option value="${s.id}" ${String(s.id) === String(servicoPreSelecionado) ? 'selected' : ''}>${s.nome}</option>`
        )
        .join('');
  } catch {
    selectServico.innerHTML = '<option value="">Erro ao carregar serviços</option>';
  }

  function mostrarFeedback(tipo, texto) {
    feedback.className = `alert ${tipo}`;
    feedback.textContent = texto;
    feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const dados = {
      nome_responsavel: document.getElementById('nome_responsavel').value.trim(),
      estabelecimento: document.getElementById('estabelecimento').value.trim(),
      tipo_estabelecimento: document.getElementById('tipo_estabelecimento').value,
      cidade: document.getElementById('cidade').value,
      telefone: document.getElementById('telefone').value.trim(),
      email: document.getElementById('email').value.trim(),
      servico_id: document.getElementById('servico_id').value,
      urgencia: document.getElementById('urgencia').value,
      descricao_problema: document.getElementById('descricao_problema').value.trim()
    };

    // Validação dinâmica em JavaScript
    if (dados.nome_responsavel.length < 3) {
      return mostrarFeedback('error', 'Informe o nome completo do responsável (mínimo 3 caracteres).');
    }
    if (dados.estabelecimento.length < 2) {
      return mostrarFeedback('error', 'Informe o nome do estabelecimento.');
    }
    if (!dados.tipo_estabelecimento || !dados.cidade || !dados.servico_id) {
      return mostrarFeedback('error', 'Selecione o tipo de estabelecimento, a cidade e o serviço.');
    }
    const digitosTelefone = dados.telefone.replace(/\D/g, '');
    if (digitosTelefone.length < 10) {
      return mostrarFeedback('error', 'Informe um telefone válido com DDD (mínimo 10 dígitos).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) {
      return mostrarFeedback('error', 'Informe um e-mail válido.');
    }
    if (dados.descricao_problema.length < 10) {
      return mostrarFeedback('error', 'Descreva melhor o problema ou necessidade (mínimo 10 caracteres).');
    }

    try {
      const res = await fetch('/api/orcamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      const resultado = await res.json();

      if (!res.ok) {
        return mostrarFeedback('error', resultado.erro || 'Falha ao enviar solicitação.');
      }

      mostrarFeedback(
        'success',
        `${resultado.mensagem} Código do chamado #${resultado.id}. Você já pode visualizá-lo na aba "Chamados (BD)".`
      );
      form.reset();
    } catch {
      mostrarFeedback('error', 'Erro de conexão com o servidor.');
    }
  });
});