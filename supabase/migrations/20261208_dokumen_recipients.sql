-- =============================================================================
-- MIGRATION: Tabel Penerima Dokumen Perjalanan (Tour Leader & Muthawif)
-- Retali Sistem - Umrah & Hajj Management
-- =============================================================================

-- 1. Buat Tabel public.dokumen_recipient_rules
CREATE TABLE IF NOT EXISTS public.dokumen_recipient_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dokumen_id UUID NOT NULL REFERENCES public.dokumen_perjalanan(id) ON DELETE CASCADE,
    recipient_role VARCHAR(50) NOT NULL CHECK (recipient_role IN ('tour_leader', 'muthawif')),
    recipient_mode VARCHAR(50) NOT NULL DEFAULT 'all' CHECK (recipient_mode IN ('all', 'selected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dokumen_recipient_rules_dokumen_id
    ON public.dokumen_recipient_rules(dokumen_id);

-- 2. Buat Tabel public.dokumen_recipient_users
CREATE TABLE IF NOT EXISTS public.dokumen_recipient_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID NOT NULL REFERENCES public.dokumen_recipient_rules(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (rule_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_dokumen_recipient_users_rule_id
    ON public.dokumen_recipient_users(rule_id);

CREATE INDEX IF NOT EXISTS idx_dokumen_recipient_users_profile_id
    ON public.dokumen_recipient_users(profile_id);

-- 3. Aktifkan Row Level Security (RLS)
ALTER TABLE public.dokumen_recipient_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dokumen_recipient_users ENABLE ROW LEVEL SECURITY;

-- 4. Kebijakan Akses (RLS Policies)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dokumen_recipient_rules'
      AND policyname = 'Allow all access to dokumen_recipient_rules'
  ) THEN
    CREATE POLICY "Allow all access to dokumen_recipient_rules"
      ON public.dokumen_recipient_rules
      FOR ALL
      USING (true)
      WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dokumen_recipient_users'
      AND policyname = 'Allow all access to dokumen_recipient_users'
  ) THEN
    CREATE POLICY "Allow all access to dokumen_recipient_users"
      ON public.dokumen_recipient_users
      FOR ALL
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
