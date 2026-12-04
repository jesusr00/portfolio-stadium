CREATE TABLE "competition" (
	"id" integer PRIMARY KEY NOT NULL,
	"closed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "single_competition" CHECK ("competition"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "ratings" (
	"voter_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"stars" integer NOT NULL,
	CONSTRAINT "ratings_voter_id_recipient_id_pk" PRIMARY KEY("voter_id","recipient_id"),
	CONSTRAINT "rating_range" CHECK ("ratings"."stars" between 1 and 5),
	CONSTRAINT "rating_other_portfolio" CHECK ("ratings"."voter_id" <> "ratings"."recipient_id")
);
--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "published_name" text;--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "preview" "bytea";--> statement-breakpoint
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_voter_id_trainers_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."trainers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_recipient_id_portfolios_owner_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."portfolios"("owner_id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
INSERT INTO competition (id) VALUES (1);
--> statement-breakpoint
UPDATE portfolios SET published_name = trainers.name FROM trainers WHERE trainers.id = portfolios.owner_id;
