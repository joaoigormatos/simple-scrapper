-- AlterTable
ALTER TABLE "Element" ADD COLUMN     "jobId" TEXT;

-- CreateIndex
CREATE INDEX "Element_jobId_idx" ON "Element"("jobId");

-- AddForeignKey
ALTER TABLE "Element" ADD CONSTRAINT "Element_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ScrapingJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
