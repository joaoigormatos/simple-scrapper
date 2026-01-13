/*
  Warnings:

  - A unique constraint covering the columns `[url,jobId]` on the table `Element` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Element_url_key";

-- CreateIndex
CREATE INDEX "Element_url_idx" ON "Element"("url");

-- CreateIndex
CREATE UNIQUE INDEX "Element_url_jobId_key" ON "Element"("url", "jobId");
