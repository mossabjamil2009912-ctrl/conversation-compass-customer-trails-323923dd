ALTER TABLE public.acts_engineers ADD COLUMN IF NOT EXISTS added_via text;
ALTER TABLE public.acts_engineers ADD COLUMN IF NOT EXISTS extra_locations text[] DEFAULT '{}'::text[] NOT NULL;
CREATE TABLE public.acts_options ("kind" text NOT NULL, "value" text NOT NULL, "created_at" timestamptz DEFAULT now() NOT NULL, PRIMARY KEY ("kind","value"));
GRANT ALL ON public.acts_options TO service_role;
ALTER TABLE public.acts_options ENABLE ROW LEVEL SECURITY;