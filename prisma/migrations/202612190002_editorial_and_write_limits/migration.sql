ALTER TABLE "Selection"
    ADD COLUMN "budget" TEXT,
    ADD COLUMN "strengths" TEXT,
    ADD COLUMN "limits" TEXT,
    ADD COLUMN "alternatives" TEXT,
    ADD COLUMN "performance" TEXT,
    ADD COLUMN "source" TEXT;

CREATE TABLE "WriteWindow" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL CHECK ("count" > 0)
);
