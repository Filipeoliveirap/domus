-- V59: Remove NOT NULL da coluna legada fornecedor em conta_a_pagar
-- para suportar o modelo atual de beneficiario (XOR pessoa / texto)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'conta_a_pagar' AND column_name = 'fornecedor'
    ) THEN
        UPDATE conta_a_pagar 
        SET beneficiario_texto = fornecedor 
        WHERE beneficiario_texto IS NULL AND fornecedor IS NOT NULL;

        ALTER TABLE conta_a_pagar ALTER COLUMN fornecedor DROP NOT NULL;
    END IF;
END $$;
