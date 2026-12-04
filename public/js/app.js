document.addEventListener('DOMContentLoaded', async () => {
  // Menu mobile hambúrguer
  const toggleBtn = document.getElementById('menu-toggle');
  const mainNav = document.getElementById('main-nav');

  if (toggleBtn && mainNav) {
    toggleBtn.addEventListener('click', () => {
      const aberta = mainNav.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', String(aberta));
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mainNav.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Carrega os 3 primeiros serviços do banco SQLite mantendo o visual das caixas
  const container = document.getElementById('home-servicos-lista');
  if (!container) return;

  const iconesPorCategoria = {
    'Câmaras Frias': '❄',
    'Exposição Comercial': '🌡',
    'Projetos e Montagem': '🔧',
    'Recorrência': '🔧'
  };

  try {
    const res = await fetch('/api/servicos');
    const servicos = await res.json();

    if (!Array.isArray(servicos) || servicos.length === 0) return;

    container.innerHTML = servicos
      .slice(0, 3)
      .map((s) => {
        const icone = iconesPorCategoria[s.categoria] || '❄';
        return `
          <article class="service-box">
            <div class="icon-badge-light" aria-hidden="true">${icone}</div>
            <h3>${s.nome}</h3>
            <p>${s.descricao}</p>
          </article>
        `;
      })
      .join('');
  } catch {
    // Mantém os cards estáticos caso o servidor ainda não tenha retornado /api/servicos
  }
});