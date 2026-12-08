-- =============================================================================
-- MIGRATION: Tabel Dokumen Perjalanan (Dokumen-Dokumen)
-- Retali Sistem - Umrah & Hajj Management
-- =============================================================================

-- 1. Buat Tabel public.dokumen_perjalanan
CREATE TABLE IF NOT EXISTS public.dokumen_perjalanan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    sub_title TEXT,
    description TEXT,
    content TEXT,
    cover TEXT,
    attachment_url TEXT,
    pdf_url TEXT,
    pdf_name TEXT,
    category VARCHAR(100) NOT NULL DEFAULT 'dokumen',
    visibility VARCHAR(50) NOT NULL DEFAULT 'public',
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Trigger untuk memperbarui updated_at secara otomatis
CREATE OR REPLACE FUNCTION public.set_dokumen_perjalanan_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_dokumen_perjalanan_updated_at ON public.dokumen_perjalanan;
CREATE TRIGGER trg_dokumen_perjalanan_updated_at
    BEFORE UPDATE ON public.dokumen_perjalanan
    FOR EACH ROW
    EXECUTE FUNCTION public.set_dokumen_perjalanan_updated_at();

-- 3. Aktifkan Row Level Security (RLS)
ALTER TABLE public.dokumen_perjalanan ENABLE ROW LEVEL SECURITY;

-- 4. Kebijakan Akses (RLS Policies)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dokumen_perjalanan'
      AND policyname = 'Allow all access to dokumen_perjalanan'
  ) THEN
    CREATE POLICY "Allow all access to dokumen_perjalanan"
      ON public.dokumen_perjalanan
      FOR ALL
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- 5. Pastikan Storage Bucket 'dokumen' tersedia untuk upload file PDF & Cover
INSERT INTO storage.buckets (id, name, public)
VALUES ('dokumen', 'dokumen', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Allow public read on dokumen bucket'
  ) THEN
    CREATE POLICY "Allow public read on dokumen bucket"
      ON storage.objects
      FOR SELECT
      USING (bucket_id = 'dokumen');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Allow authenticated insert on dokumen bucket'
  ) THEN
    CREATE POLICY "Allow authenticated insert on dokumen bucket"
      ON storage.objects
      FOR INSERT
      WITH CHECK (bucket_id = 'dokumen');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Allow authenticated update on dokumen bucket'
  ) THEN
    CREATE POLICY "Allow authenticated update on dokumen bucket"
      ON storage.objects
      FOR UPDATE
      USING (bucket_id = 'dokumen');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Allow authenticated delete on dokumen bucket'
  ) THEN
    CREATE POLICY "Allow authenticated delete on dokumen bucket"
      ON storage.objects
      FOR DELETE
      USING (bucket_id = 'dokumen');
  END IF;
END $$;
