-- Drain publications, votes and organizer closes before creating the FK.
-- Taking the table lock up front avoids lock upgrades and still allows reads.
LOCK TABLE public.competition IN EXCLUSIVE MODE;
--> statement-breakpoint
CREATE TABLE "pokemon_draw" (
  "competition_id" integer PRIMARY KEY NOT NULL,
  "seed" uuid DEFAULT gen_random_uuid() NOT NULL,
  "voting_started" boolean DEFAULT false NOT NULL,
  CONSTRAINT "pokemon_draw_competition_id_competition_id_fk"
    FOREIGN KEY ("competition_id") REFERENCES "public"."competition"("id")
);
--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "registration_order" integer;
--> statement-breakpoint
-- Historical portfolios have no signup timestamp. Freeze the old tiebreak once.
WITH legacy AS (
  SELECT p.owner_id, row_number() OVER (
    ORDER BY lower(coalesce(p.published_name, t.name)), p.owner_id
  ) AS position
  FROM public.portfolios p JOIN public.trainers t ON t.id = p.owner_id
)
UPDATE public.portfolios p SET registration_order = legacy.position
FROM legacy WHERE legacy.owner_id = p.owner_id;
--> statement-breakpoint
ALTER TABLE "portfolios"
  ALTER COLUMN "registration_order" SET NOT NULL,
  ADD CONSTRAINT "portfolios_registration_order_unique" UNIQUE("registration_order");
--> statement-breakpoint
-- Serialize signups across connections. An upsert on an existing portfolio or a
-- rolled-back signup leaves the next slot free. Older application versions use
-- the same default and keep publishing during a rolling deployment.
CREATE FUNCTION public.next_portfolio_registration() RETURNS integer
LANGUAGE plpgsql VOLATILE AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('portfolio-stadium:registration', 0));
  RETURN (SELECT coalesce(max(registration_order), 0) + 1 FROM public.portfolios);
END;
$$;
--> statement-breakpoint
ALTER TABLE "portfolios" ALTER COLUMN "registration_order"
  SET DEFAULT public.next_portfolio_registration();
--> statement-breakpoint
CREATE FUNCTION public.start_pokemon_voting() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.pokemon_draw SET voting_started = true
  WHERE competition_id = 1 AND NOT voting_started;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER start_pokemon_voting AFTER INSERT ON public.ratings
FOR EACH ROW EXECUTE FUNCTION public.start_pokemon_voting();
--> statement-breakpoint
INSERT INTO public.pokemon_draw (competition_id, voting_started)
SELECT id, EXISTS (SELECT 1 FROM public.ratings) FROM public.competition;
