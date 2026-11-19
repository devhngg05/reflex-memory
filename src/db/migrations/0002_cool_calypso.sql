CREATE TABLE "site_settings" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"site_name" text DEFAULT 'Reflex Academy' NOT NULL,
	"logo_url" text,
	"favicon_url" text,
	"tagline" text DEFAULT 'Học vững, phản xạ nhanh',
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "cover_image" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "school" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "major" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "study_goal" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "target_score" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_study_sets_creator" ON "study_sets" USING btree ("creator_id");