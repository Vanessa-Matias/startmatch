-- 2026-11-auditoria-novos-eventos.sql
-- ====================================
-- A auditoria passa a registrar manifestações de interesse, matches e análises de IA.
-- Isso exige 3 novos valores no tipo (enum) da coluna de tipo de evento da tabela
-- log_auditoria.
--
-- QUANDO RODAR: em produção (Supabase), UMA vez no SQL Editor, ANTES de subir a nova
-- versão da API. Pode ser rodado mais de uma vez sem erro. Se este script não for
-- rodado, nada quebra: a auditoria é "melhor esforço" e apenas deixa de gravar esses
-- 3 tipos novos.

DO $$
DECLARE
  nome_tipo text;
BEGIN
  SELECT udt_name INTO nome_tipo
  FROM information_schema.columns
  WHERE table_name = 'log_auditoria'
    AND column_name IN ('tipo_evento', 'tipoEvento')
  LIMIT 1;

  IF nome_tipo IS NULL THEN
    RAISE NOTICE 'Coluna de tipo de evento não encontrada em log_auditoria; nada a fazer.';
    RETURN;
  END IF;

  EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', nome_tipo, 'interesse');
  EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', nome_tipo, 'match');
  EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', nome_tipo, 'ia');
END $$;
