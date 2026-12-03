CREATE TABLE "comments" (
	"id" text PRIMARY KEY NOT NULL,
	"ring" text NOT NULL,
	"person" text NOT NULL,
	"body" text NOT NULL,
	"created" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ratings" (
	"ring" text NOT NULL,
	"person" text NOT NULL,
	"score" integer NOT NULL,
	CONSTRAINT "ratings_ring_person_pk" PRIMARY KEY("ring","person")
);
--> statement-breakpoint
CREATE TABLE "rings" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"image" text NOT NULL,
	"note" text NOT NULL,
	"author" text NOT NULL,
	"created" bigint NOT NULL
);
