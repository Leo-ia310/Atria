-- Additive: old quantity columns and document contents retain their meaning.
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS factor_exacto numeric(26,12);
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS referencia_codigo text;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS equivalencia numeric(26,12);
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS nombre text;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS precio_venta numeric(18,4);
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS codigo_barras text;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS activa boolean NOT NULL DEFAULT true;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS solo_enteros boolean NOT NULL DEFAULT false;
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS actualizado_en timestamptz NOT NULL DEFAULT now();
ALTER TABLE producto_unidades ADD COLUMN IF NOT EXISTS eliminado_en timestamptz;
ALTER TABLE venta_detalle ADD COLUMN IF NOT EXISTS unidad_snapshot jsonb;
ALTER TABLE compra_detalle ADD COLUMN IF NOT EXISTS unidad_snapshot jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS presentacion_barcode_local_uq ON producto_unidades(producto_id,codigo_barras) WHERE codigo_barras IS NOT NULL AND eliminado_en IS NULL;
INSERT INTO unidades_medida(empresa_id,codigo,nombre,es_base)
SELECT e.id,u.codigo,u.nombre,false FROM empresas e CROSS JOIN (VALUES
 ('LB','Libra'),('QQ100LB','Quintal de 100 lb'),('GAL_US','Galón US')
) u(codigo,nombre) ON CONFLICT(empresa_id,codigo) DO NOTHING;
--> statement-breakpoint
-- A rolled-back application must never interpret a saved presentation as base units.
CREATE OR REPLACE FUNCTION arca_unit_document_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='comercial_conversiones' THEN
  IF EXISTS(SELECT 1 FROM comercial_revisiones r WHERE r.empresa_id=NEW.empresa_id AND r.origen_id=NEW.origen_id AND r.version=NEW.revision AND r.snapshot->>'unitProtocol'='1')
     AND coalesce(current_setting('app.product_units_protocol',true),'')<>'1' THEN
   RAISE EXCEPTION 'ARCA requiere una version compatible con presentaciones para convertir este documento';
  END IF;
 ELSE
  IF EXISTS(SELECT 1 FROM comercial_revisiones r WHERE r.empresa_id=NEW.empresa_id AND r.origen_id=NEW.origen_id AND r.snapshot->>'unitProtocol'='1')
     AND coalesce(NEW.snapshot->>'unitProtocol','')<>'1' THEN
   RAISE EXCEPTION 'No se pueden eliminar silenciosamente las unidades del documento';
  END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS arca_unit_conversion_guard ON comercial_conversiones;
CREATE TRIGGER arca_unit_conversion_guard BEFORE INSERT ON comercial_conversiones FOR EACH ROW EXECUTE FUNCTION arca_unit_document_guard();
DROP TRIGGER IF EXISTS arca_unit_revision_guard ON comercial_revisiones;
CREATE TRIGGER arca_unit_revision_guard BEFORE INSERT ON comercial_revisiones FOR EACH ROW EXECUTE FUNCTION arca_unit_document_guard();
--> statement-breakpoint
-- The same scanner code cannot refer to a base product and a different presentation.
CREATE OR REPLACE FUNCTION arca_product_barcode_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE tenant uuid; code text;
BEGIN
 code:=nullif(trim(NEW.codigo_barras),'');
 IF code IS NULL THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW.codigo_barras IS NOT DISTINCT FROM OLD.codigo_barras THEN RETURN NEW; END IF;
 IF TG_TABLE_NAME='productos' THEN tenant:=NEW.empresa_id;
 ELSE SELECT empresa_id INTO tenant FROM productos WHERE id=NEW.producto_id; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(tenant::text||':barcode:'||code,0));
 IF TG_TABLE_NAME='productos' THEN
  IF EXISTS(SELECT 1 FROM producto_unidades u JOIN productos p ON p.id=u.producto_id WHERE p.empresa_id=tenant AND u.codigo_barras=code AND u.eliminado_en IS NULL)
   OR EXISTS(SELECT 1 FROM productos p WHERE p.empresa_id=tenant AND p.id<>NEW.id AND p.codigo_barras=code AND p.eliminado_en IS NULL) THEN
   RAISE EXCEPTION 'Codigo de barras ya asignado';
  END IF;
 ELSE
  IF EXISTS(SELECT 1 FROM productos p WHERE p.empresa_id=tenant AND p.codigo_barras=code AND p.eliminado_en IS NULL)
   OR EXISTS(SELECT 1 FROM producto_unidades u JOIN productos p ON p.id=u.producto_id WHERE p.empresa_id=tenant AND u.id<>NEW.id AND u.codigo_barras=code AND u.eliminado_en IS NULL) THEN
   RAISE EXCEPTION 'Codigo de barras ya asignado';
  END IF;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS arca_product_barcode_guard ON productos;
CREATE TRIGGER arca_product_barcode_guard BEFORE INSERT OR UPDATE OF codigo_barras ON productos FOR EACH ROW EXECUTE FUNCTION arca_product_barcode_guard();
DROP TRIGGER IF EXISTS arca_presentation_barcode_guard ON producto_unidades;
CREATE TRIGGER arca_presentation_barcode_guard BEFORE INSERT OR UPDATE OF codigo_barras ON producto_unidades FOR EACH ROW EXECUTE FUNCTION arca_product_barcode_guard();
