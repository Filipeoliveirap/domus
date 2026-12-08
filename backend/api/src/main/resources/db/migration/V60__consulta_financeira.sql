ALTER TABLE igreja ADD COLUMN consulta_financeira_para_todos BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE usuario_capacidade DROP CONSTRAINT chk_usuario_capacidade_valor;
ALTER TABLE usuario_capacidade ADD CONSTRAINT chk_usuario_capacidade_valor
    CHECK (capacidade IN ('SECRETARIO', 'TESOUREIRO', 'FINANCEIRO_LEITURA'));
