ALTER TABLE "competition" ADD COLUMN "daily_owner_id" uuid;--> statement-breakpoint
ALTER TABLE "competition" ADD COLUMN "daily_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "competition" ADD CONSTRAINT "competition_daily_owner_id_portfolios_owner_id_fk" FOREIGN KEY ("daily_owner_id") REFERENCES "public"."portfolios"("owner_id") ON DELETE set null ON UPDATE no action;