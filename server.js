const express = require('express');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

const isVercel = Boolean(process.env.VERCEL);
const dbDir = isVercel ? '/tmp/coopertec-db' : path.join(__dirname, 'database');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'coopertec.db');
const schemaPath = path.join(__dirname, 'database', 'schema.sql');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar no SQLite:', err.message);
    process.exit(1);
  }
  console.log('Conectado ao banco SQLite em:', dbPath);
});

const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
db.exec(schemaSQL, (err) => {
  if (err) {
    console.error('Erro ao executar schema.sql:', err.message);
  }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Listar serviços
app.get('/api/servicos', (req, res) => {
  db.all('SELECT * FROM servicos ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: 'Erro ao buscar serviços.' });
    return res.json(rows || []);
  });
});

// Cadastrar solicitação de orçamento
app.post('/api/orcamentos', (req, res) => {
  const {
    nome_responsavel,
    estabelecimento,
    tipo_estabelecimento,
    telefone,
    email,
    cidade,
    servico_id,
    urgencia,
    descricao_problema
  } = req.body || {};

  if (
    !nome_responsavel ||
    !estabelecimento ||
    !tipo_estabelecimento ||
    !telefone ||
    !email ||
    !cidade ||
    !servico_id ||
    !urgencia ||
    !descricao_problema
  ) {
    return res.status(400).json({ erro: 'Preencha todos os campos obrigatórios.' });
  }

  const sql = `
    INSERT INTO solicitacoes_orcamento (
      nome_responsavel, estabelecimento, tipo_estabelecimento,
      telefone, email, cidade, servico_id, urgencia, descricao_problema
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const params = [
    String(nome_responsavel).trim(),
    String(estabelecimento).trim(),
    String(tipo_estabelecimento).trim(),
    String(telefone).trim(),
    String(email).trim(),
    String(cidade).trim(),
    Number(servico_id),
    String(urgencia).trim(),
    String(descricao_problema).trim()
  ];

  db.run(sql, params, function (err) {
    if (err) {
      console.error('Erro ao salvar solicitação:', err);
      return res.status(500).json({ erro: 'Erro ao salvar solicitação no banco de dados.' });
    }
    return res.status(201).json({
      mensagem: 'Solicitação de orçamento registrada com sucesso!',
      id: this.lastID
    });
  });
});

// Listar orçamentos/chamados salvos no banco
app.get('/api/orcamentos', (req, res) => {
  const sql = `
    SELECT
      o.*,
      s.nome AS servico_nome,
      s.categoria AS servico_categoria
    FROM solicitacoes_orcamento o
    LEFT JOIN servicos s ON o.servico_id = s.id
    ORDER BY o.criado_em DESC, o.id DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ erro: 'Erro ao carregar chamados.' });
    return res.json(rows || []);
  });
});

// Atualizar status de um chamado
app.patch('/api/orcamentos/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const permitidos = ['Pendente', 'Em Atendimento', 'Concluído'];

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID do chamado inválido.' });
  }

  if (!permitidos.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido.' });
  }

  db.run(
    'UPDATE solicitacoes_orcamento SET status = ? WHERE id = ?',
    [status, id],
    function (err) {
      if (err) return res.status(500).json({ erro: 'Erro ao atualizar status.' });
      if (this.changes === 0) return res.status(404).json({ erro: 'Chamado não encontrado.' });
      return res.json({ mensagem: 'Status atualizado com sucesso.' });
    }
  );
});

// Listar / consultar notas fiscais
app.get('/api/notas-fiscais', (req, res) => {
  const termo = (req.query.busca || '').trim();

  if (!termo) {
    db.all('SELECT * FROM notas_fiscais ORDER BY id DESC', [], (err, rows) => {
      if (err) return res.status(500).json({ erro: 'Erro ao listar notas fiscais.' });
      return res.json(rows || []);
    });
    return;
  }

  const sql = `
    SELECT * FROM notas_fiscais
    WHERE LOWER(numero_nota) LIKE LOWER(?)
       OR LOWER(cnpj_cliente) LIKE LOWER(?)
       OR LOWER(estabelecimento) LIKE LOWER(?)
    ORDER BY id DESC
  `;
  const like = `%${termo}%`;

  db.all(sql, [like, like, like], (err, rows) => {
    if (err) return res.status(500).json({ erro: 'Erro ao consultar notas fiscais.' });
    return res.json(rows || []);
  });
});

// Cadastrar nova nota fiscal
app.post('/api/notas-fiscais', (req, res) => {
  const {
    numero_nota,
    cnpj_cliente,
    estabelecimento,
    servico_realizado,
    valor_total,
    data_emissao,
    status_pagamento
  } = req.body || {};

  if (
    !numero_nota ||
    !cnpj_cliente ||
    !estabelecimento ||
    !servico_realizado ||
    valor_total === undefined ||
    valor_total === null ||
    !data_emissao ||
    !status_pagamento
  ) {
    return res.status(400).json({ erro: 'Preencha todos os campos da nota fiscal.' });
  }

  const valorNum = Number(String(valor_total).replace(',', '.'));
  if (Number.isNaN(valorNum) || valorNum <= 0) {
    return res.status(400).json({ erro: 'Informe um valor válido maior que zero.' });
  }

  const sql = `
    INSERT INTO notas_fiscais (
      numero_nota, cnpj_cliente, estabelecimento,
      servico_realizado, valor_total, data_emissao, status_pagamento
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  const params = [
    String(numero_nota).trim().toUpperCase(),
    String(cnpj_cliente).trim(),
    String(estabelecimento).trim(),
    String(servico_realizado).trim(),
    valorNum,
    String(data_emissao).trim(),
    String(status_pagamento).trim()
  ];

  db.run(sql, params, function (err) {
    if (err) {
      if (err.message && err.message.includes('UNIQUE')) {
        return res.status(409).json({ erro: 'Já existe uma nota fiscal com esse número.' });
      }
      return res.status(500).json({ erro: 'Erro ao salvar nota fiscal no banco.' });
    }
    return res.status(201).json({
      mensagem: 'Nota fiscal cadastrada com sucesso!',
      id: this.lastID
    });
  });
});

// Atualizar status de pagamento da nota fiscal
app.patch('/api/notas-fiscais/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status_pagamento } = req.body || {};
  const permitidos = ['Aguardando', 'Pago'];

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID da nota fiscal inválido.' });
  }

  if (!permitidos.includes(status_pagamento)) {
    return res.status(400).json({ erro: 'Status de pagamento inválido.' });
  }

  db.run(
    'UPDATE notas_fiscais SET status_pagamento = ? WHERE id = ?',
    [status_pagamento, id],
    function (err) {
      if (err) return res.status(500).json({ erro: 'Erro ao atualizar status da nota fiscal.' });
      if (this.changes === 0) return res.status(404).json({ erro: 'Nota fiscal não encontrada.' });
      return res.json({ mensagem: 'Status da nota fiscal atualizado.' });
    }
  );
});

// Excluir nota fiscal
app.delete('/api/notas-fiscais/:id', (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: 'ID da nota fiscal inválido.' });
  }

  db.run('DELETE FROM notas_fiscais WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ erro: 'Erro ao excluir nota fiscal.' });
    if (this.changes === 0) return res.status(404).json({ erro: 'Nota fiscal não encontrada.' });
    return res.json({ mensagem: 'Nota fiscal excluída com sucesso.' });
  });
});


if (!isVercel) {
  app.listen(PORT, () => {
    console.log(`Servidor CooperTec rodando em http://localhost:${PORT}`);
  });
}

module.exports = app;