CREATE TABLE "cache" (
	"tool" text NOT NULL,
	"input_hash" text NOT NULL,
	"result" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "cache_tool_input_hash_pk" PRIMARY KEY("tool","input_hash")
);
--> statement-breakpoint
CREATE INDEX "cache_expires_at_idx" ON "cache" USING btree ("expires_at");