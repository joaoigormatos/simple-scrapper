import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ElementsService } from "../elements/elements.service";
import { ScraperService } from "../scraper/scraper.service";
import { TriggerScrapingDto } from "./dto/trigger-scraping.dto";
import { v4 as uuidv4 } from "uuid";

enum JobStatus {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

@Injectable()
export class ScrapingService {
  private activeJobs: Map<string, any> = new Map();

  constructor(
    private prisma: PrismaService,
    private elementsService: ElementsService,
    private scraperService: ScraperService
  ) {}

  async triggerScraping(dto: TriggerScrapingDto) {
    const jobId = uuidv4();

    const job = await this.prisma.scrapingJob.create({
      data: {
        id: jobId,
        status: JobStatus.PENDING,
        elementsCount: 0,
      },
    });

    this.processScraping(jobId, dto).catch((error) => {
      console.error(`Job ${jobId} failed:`, error);
    });

    return {
      jobId: job.id,
      status: job.status,
      startedAt: job.startedAt,
    };
  }

  async getJobStatus(jobId: string) {
    const job = await this.prisma.scrapingJob.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      return null;
    }

    const elements = await this.elementsService.findByJobId(jobId);

    return {
      job: {
        id: job.id,
        status: job.status,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        elementsCount: job.elementsCount,
        errors: job.errors,
      },
      elements: elements,
    };
  }

  private async processScraping(jobId: string, dto: TriggerScrapingDto) {
    await this.prisma.scrapingJob.update({
      where: { id: jobId },
      data: { status: JobStatus.RUNNING },
    });

    let totalElementsCount = 0;

    try {
      const config = {
        baseUrl: dto.url,
        scrollDelay: dto.scrollDelay || 2000,
        maxPages: dto.maxPages || 10,
        timeout: dto.timeout || 30000,
      };

      const elements = await this.scraperService.runAutoScraping(
        config,
        {
          headless: true,
          screenshotOnError: true,
          screenshotPath: "./screenshots",
        },
        async (extractedElements) => {
          const elementsToCreate = extractedElements
            .filter((e) => e.title && e.title.trim().length >= 3 && e.url)
            .map((e) => ({
              title: e.title.trim(),
              price: e.price,
              location: e.location,
              url: e.url,
              metadata: e.metadata,
            }));

          console.log(
            `Filtered ${extractedElements.length} elements to ${elementsToCreate.length} valid elements`
          );

          if (elementsToCreate.length > 0) {
            const saved = await this.elementsService.createManyWithJobId(
              elementsToCreate,
              jobId
            );

            console.log(`Saved ${saved.length} elements to database`);

            totalElementsCount += saved.length;

            await this.prisma.scrapingJob.update({
              where: { id: jobId },
              data: {
                elementsCount: totalElementsCount,
              },
            });
          }
        }
      );

      await this.prisma.scrapingJob.update({
        where: { id: jobId },
        data: {
          status: JobStatus.COMPLETED,
          completedAt: new Date(),
          elementsCount: totalElementsCount,
        },
      });
    } catch (error) {
      await this.prisma.scrapingJob.update({
        where: { id: jobId },
        data: {
          status: JobStatus.FAILED,
          completedAt: new Date(),
          elementsCount: totalElementsCount,
          errors: {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
          },
        },
      });
    }
  }
}
