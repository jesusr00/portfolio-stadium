CREATE TABLE "news_views" (
	"viewer_id" uuid NOT NULL,
	"news_id" uuid NOT NULL,
	CONSTRAINT "news_views_viewer_id_news_id_pk" PRIMARY KEY("viewer_id","news_id")
);
--> statement-breakpoint
CREATE TABLE "portfolio_news" (
	"owner_id" uuid PRIMARY KEY NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"body" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portfolio_news_id_unique" UNIQUE("id"),
	CONSTRAINT "portfolio_news_body_length" CHECK (char_length(btrim("portfolio_news"."body")) between 1 and 280)
);
--> statement-breakpoint
ALTER TABLE "news_views" ADD CONSTRAINT "news_views_viewer_id_trainers_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."trainers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_views" ADD CONSTRAINT "news_views_news_id_portfolio_news_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."portfolio_news"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_news" ADD CONSTRAINT "portfolio_news_owner_id_portfolios_owner_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."portfolios"("owner_id") ON DELETE cascade ON UPDATE no action;