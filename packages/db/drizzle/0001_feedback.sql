CREATE TABLE "feedback" (
	"author_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_author_id_submission_id_pk" PRIMARY KEY("author_id","submission_id"),
	CONSTRAINT "feedback_other_portfolio" CHECK ("feedback"."author_id" <> "feedback"."recipient_id"),
	CONSTRAINT "feedback_comment_length" CHECK (char_length(btrim("feedback"."comment")) between 1 and 2000)
);
--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_author_id_trainers_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_recipient_id_portfolios_owner_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."portfolios"("owner_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_inbox_idx" ON "feedback" USING btree ("recipient_id","created_at");