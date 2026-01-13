import { Test, TestingModule } from "@nestjs/testing";
import { ScrapingController } from "./scraping.controller";
import { ScrapingService } from "./scraping.service";
import { TriggerScrapingDto } from "./dto/trigger-scraping.dto";

describe("ScrapingController", () => {
  let controller: ScrapingController;
  let service: ScrapingService;

  const mockScrapingService = {
    triggerScraping: jest.fn(),
    getJobStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScrapingController],
      providers: [
        {
          provide: ScrapingService,
          useValue: mockScrapingService,
        },
      ],
    }).compile();

    controller = module.get<ScrapingController>(ScrapingController);
    service = module.get<ScrapingService>(ScrapingService);

    jest.clearAllMocks();
  });

  describe("triggerScraping", () => {
    it("should trigger scraping and return job info", async () => {
      const dto: TriggerScrapingDto = { url: "https://example.com" };
      const expectedResult = {
        jobId: "job-123",
        status: "PENDING",
        startedAt: new Date(),
      };

      mockScrapingService.triggerScraping.mockResolvedValue(expectedResult);

      const result = await controller.triggerScraping(dto);

      expect(service.triggerScraping).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe("getJobStatus", () => {
    it("should return job status and elements", async () => {
      const jobId = "job-123";
      const expectedResult = {
        job: {
          id: jobId,
          status: "RUNNING",
          startedAt: new Date(),
          completedAt: null,
          elementsCount: 2,
          errors: null,
        },
        elements: [
          {
            id: "1",
            title: "Element 1",
            url: "https://example.com/1",
          },
        ],
      };

      mockScrapingService.getJobStatus.mockResolvedValue(expectedResult);

      const result = await controller.getJobStatus(jobId);

      expect(service.getJobStatus).toHaveBeenCalledWith(jobId);
      expect(result).toEqual(expectedResult);
    });
  });
});
