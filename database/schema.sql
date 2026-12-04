PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS servicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL,
  prazo_estimado TEXT NOT NULL,
  destaque INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS solicitacoes_orcamento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome_responsavel TEXT NOT NULL,
  estabelecimento TEXT NOT NULL,
  tipo_estabelecimento TEXT NOT NULL,
  telefone TEXT NOT NULL,
  email TEXT NOT NULL,
  cidade TEXT NOT NULL,
  servico_id INTEGER NOT NULL,
  urgencia TEXT NOT NULL,
  descricao_problema TEXT NOT NULL,
  status TEXT DEFAULT 'Pendente',
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (servico_id) REFERENCES servicos(id)
);

CREATE TABLE IF NOT EXISTS notas_fiscais (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero_nota TEXT NOT NULL UNIQUE,
  cnpj_cliente TEXT NOT NULL,
  estabelecimento TEXT NOT NULL,
  servico_realizado TEXT NOT NULL,
  valor_total REAL NOT NULL,
  data_emissao TEXT NOT NULL,
  status_pagamento TEXT NOT NULL
);

-- Dados iniciais de serviços
INSERT OR IGNORE INTO servicos (id, nome, categoria, descricao, prazo_estimado, destaque) VALUES
(1, 'Manutenção de Câmaras Frias', 'Câmaras Frias', 'Diagnóstico térmico, troca de gás refrigerante, limpeza de evaporadores e regulagem de comandos.', 'Até 24h', 1),
(2, 'Reparo em Balcões e Ilhas Refrigeradas', 'Exposição Comercial', 'Correção de vazamentos, troca de compressores, termostatos e vedação para açougues e mercados.', 'Até 24h', 1),
(3, 'Instalação de Sistemas de Refrigeração', 'Projetos e Montagem', 'Dimensionamento e instalação completa de equipamentos comerciais sob medida para o seu ponto.', '2 a 5 dias úteis', 1),
(4, 'Contrato de Manutenção Preventiva', 'Recorrência', 'Inspeções periódicas programadas para evitar paradas críticas em restaurantes, mercados e açougues.', 'Mensal / Trimestral', 0);

-- Dados iniciais de notas fiscais para consulta
INSERT OR IGNORE INTO notas_fiscais (id, numero_nota, cnpj_cliente, estabelecimento, servico_realizado, valor_total, data_emissao, status_pagamento) VALUES
(1, 'NF-001042', '12.345.678/0001-90', 'Açougue Bom Corte Guarulhos', 'Manutenção corretiva em câmara fria de resfriados', 1450.00, '2026-11-18', 'Pago'),
(2, 'NF-001043', '98.765.432/0001-10', 'Mercado Central SP', 'Troca de compressor e carga de gás em ilha refrigerada', 2380.50, '2026-11-25', 'Pago'),
(3, 'NF-001044', '45.678.912/0001-55', 'Restaurante Sabor da Vila', 'Manutenção preventiva trimestral e limpeza de serpentina', 690.00, '2026-12-01', 'Aguardando');