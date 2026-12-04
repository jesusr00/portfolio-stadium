ALTER TABLE "trainers" ALTER COLUMN "alias_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "auth_issuer" text;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "auth_subject" text;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "trainers_auth_identity_unique" UNIQUE("auth_issuer","auth_subject");