CREATE TABLE "quiz_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"set_id" text NOT NULL,
	"mode" text NOT NULL,
	"question_snapshot" jsonb NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"submitted_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD COLUMN "quiz_session_id" text;--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD COLUMN "question_id" text;--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD COLUMN "mode" text DEFAULT 'daily' NOT NULL;--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD COLUMN "reflex_score" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "study_sets" ADD COLUMN "source_hash" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "data_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "last_submission_id" text;--> statement-breakpoint
ALTER TABLE "quiz_sessions" ADD CONSTRAINT "quiz_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_sessions" ADD CONSTRAINT "quiz_sessions_set_id_study_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."study_sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_quiz_sessions_user_started" ON "quiz_sessions" USING btree ("user_id","started_at");--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD CONSTRAINT "attempt_logs_quiz_session_id_quiz_sessions_id_fk" FOREIGN KEY ("quiz_session_id") REFERENCES "public"."quiz_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_logs" ADD CONSTRAINT "attempt_logs_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_study_sets_source_hash" ON "study_sets" USING btree ("source_hash");