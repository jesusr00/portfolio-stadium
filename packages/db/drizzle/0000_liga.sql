CREATE TABLE "ballots" (
	"voter_id" uuid PRIMARY KEY NOT NULL,
	"first" uuid NOT NULL,
	"second" uuid NOT NULL,
	"third" uuid NOT NULL,
	CONSTRAINT "three_distinct_choices" CHECK ("ballots"."first" <> "ballots"."second" AND "ballots"."first" <> "ballots"."third" AND "ballots"."second" <> "ballots"."third"),
	CONSTRAINT "only_other_portfolios" CHECK ("ballots"."voter_id" NOT IN ("ballots"."first", "ballots"."second", "ballots"."third"))
);
--> statement-breakpoint
CREATE TABLE "portfolios" (
	"owner_id" uuid PRIMARY KEY NOT NULL,
	"url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"trainer_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trainers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"alias_key" text NOT NULL,
	CONSTRAINT "trainers_alias_key_unique" UNIQUE("alias_key")
);
--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_voter_id_trainers_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_first_portfolios_owner_id_fk" FOREIGN KEY ("first") REFERENCES "public"."portfolios"("owner_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_second_portfolios_owner_id_fk" FOREIGN KEY ("second") REFERENCES "public"."portfolios"("owner_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ballots" ADD CONSTRAINT "ballots_third_portfolios_owner_id_fk" FOREIGN KEY ("third") REFERENCES "public"."portfolios"("owner_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolios" ADD CONSTRAINT "portfolios_owner_id_trainers_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_trainer_id_trainers_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;