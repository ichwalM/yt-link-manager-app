-- CreateTable
CREATE TABLE "LinkEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip" TEXT,
    "inputUrl" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "title" TEXT,
    "channel" TEXT,
    "durationSec" INTEGER,
    "thumbnail" TEXT
);

-- CreateIndex
CREATE INDEX "LinkEvent_createdAt_idx" ON "LinkEvent"("createdAt");

-- CreateIndex
CREATE INDEX "LinkEvent_videoId_idx" ON "LinkEvent"("videoId");
