CREATE TABLE "service_status" (
	"service" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"latency_ms" integer NOT NULL,
	"checked_at" timestamp with time zone NOT NULL
);
