CREATE TABLE "rate_limits" (
	"ip_hash" text NOT NULL,
	"tool" text NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rate_limits_ip_hash_tool_pk" PRIMARY KEY("ip_hash","tool")
);
--> statement-breakpoint
CREATE INDEX "rate_limits_reset_at_idx" ON "rate_limits" USING btree ("reset_at");