-- Agrega el tipo de antecedente VACUNA_PREVIA (vacunas aplicadas antes de registrar a la mascota).
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT conname FROM pg_constraint
           WHERE conrelid = 'antecedentes_clinicos'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%CIRUGIA_PREVIA%'
  LOOP
    EXECUTE format('ALTER TABLE antecedentes_clinicos DROP CONSTRAINT %I', r.conname);
  END LOOP;
  ALTER TABLE antecedentes_clinicos ADD CONSTRAINT chk_antecedente_tipo
    CHECK (tipo IN ('ALERGIA', 'ENFERMEDAD_CRONICA', 'CIRUGIA_PREVIA', 'VACUNA_PREVIA'));
END $$;
