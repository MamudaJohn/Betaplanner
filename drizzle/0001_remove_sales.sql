ALTER TABLE "properties" ALTER COLUMN "availability" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "properties" ALTER COLUMN "availability" SET DEFAULT 'draft'::text;--> statement-breakpoint
DROP TYPE "public"."availability_status";--> statement-breakpoint
CREATE TYPE "public"."availability_status" AS ENUM('draft', 'published', 'let', 'withdrawn');--> statement-breakpoint
ALTER TABLE "properties" ALTER COLUMN "availability" SET DEFAULT 'draft'::"public"."availability_status";--> statement-breakpoint
ALTER TABLE "properties" ALTER COLUMN "availability" SET DATA TYPE "public"."availability_status" USING "availability"::"public"."availability_status";