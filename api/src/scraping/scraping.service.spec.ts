import { Test, TestingModule } from '@nestjs/testing';
import { ScrapingService } from './scraping.service';
import { PrismaService } from '../prisma/prisma.service';
import { ElementsService } from '../elements/elements.service';
import { ScraperService } from '../scraper/scraper.service';
import { TriggerScrapingDto } from './dto/trigger-scraping.dto';

describe('ScrapingService', () => {
  let service: ScrapingService;
  let prismaService: PrismaService;
  let elementsService: ElementsService;
  let scraperService: ScraperService;

  const mockPrismaService = {
    scrapingJob: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockElementsService = {
    findByJobId: jest.fn(),
    createManyWithJobId: jest.fn(),
  };

  const mockScraperService = {
    runAutoScraping: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScrapingService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ElementsService,
          useValue: mockElementsService,
        },
        {
          provide: ScraperService,
          useValue: mockScraperService,
        },
      ],
    }).compile();

    service = module.get<ScrapingService>(ScrapingService);
    prismaService = module.get<PrismaService>(PrismaService);
    elementsService = module.get<ElementsService>(ElementsService);
    scraperService = module.get<ScraperService>(ScraperService);

    jest.clearAllMocks();
  });

  describe('triggerScraping', () => {
    it('should create job and return jobId', async () => {
      const dto: TriggerScrapingDto = { url: 'https://example.com' };
      const mockJob = {
        id: 'job-123',
        status: 'PENDING',
        startedAt: new Date(),
        elementsCount: 0,
      };

      mockPrismaService.scrapingJob.create.mockResolvedValue(mockJob);

      const result = await service.triggerScraping(dto);

      expect(mockPrismaService.scrapingJob.create).toHaveBeenCalled();
      expect(result).toHaveProperty('jobId');
      expect(result.jobId).toBe('job-123');
      expect(result.status).toBe('PENDING');
    });

    it('should start async processing', async () => {
      const dto: TriggerScrapingDto = { url: 'https://example.com' };
      const mockJob = {
        id: 'job-123',
        status: 'PENDING',
        startedAt: new Date(),
        elementsCount: 0,
      };

      mockPrismaService.scrapingJob.create.mockResolvedValue(mockJob);
      mockScraperService.runAutoScraping.mockResolvedValue([]);

      await service.triggerScraping(dto);

      expect(mockPrismaService.scrapingJob.create).toHaveBeenCalled();
    });
  });

  describe('getJobStatus', () => {
    it('should return job status with elements', async () => {
      const jobId = 'job-123';
      const mockJob = {
        id: jobId,
        status: 'RUNNING',
        startedAt: new Date(),
        completedAt: null,
        elementsCount: 2,
        errors: null,
      };

      const mockElements = [
        {
          id: '1',
          title: 'Element 1',
          url: 'https://example.com/1',
        },
      ];

      mockPrismaService.scrapingJob.findUnique.mockResolvedValue(mockJob);
      mockElementsService.findByJobId.mockResolvedValue(mockElements);

      const result = await service.getJobStatus(jobId);

      expect(mockPrismaService.scrapingJob.findUnique).toHaveBeenCalledWith({
        where: { id: jobId },
      });
      expect(mockElementsService.findByJobId).toHaveBeenCalledWith(jobId);
      expect(result).not.toBeNull();
      expect(result).toHaveProperty('job');
      expect(result).toHaveProperty('elements');
      expect(result!.job.id).toBe(jobId);
      expect(result!.elements).toEqual(mockElements);
    });

    it('should return null when job not found', async () => {
      const jobId = 'non-existent';

      mockPrismaService.scrapingJob.findUnique.mockResolvedValue(null);

      const result = await service.getJobStatus(jobId);

      expect(result).toBeNull();
    });
  });
});
