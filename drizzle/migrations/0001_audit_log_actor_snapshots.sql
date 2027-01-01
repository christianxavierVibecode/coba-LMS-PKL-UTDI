ALTER TABLE "audit_logs"
	ADD COLUMN IF NOT EXISTS "actor_name_snapshot" text;
--> statement-breakpoint
ALTER TABLE "audit_logs"
	ADD COLUMN IF NOT EXISTS "actor_email_snapshot" text;
