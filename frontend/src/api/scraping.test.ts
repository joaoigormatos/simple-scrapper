import { describe, it, expect, vi, beforeEach } from "vitest";
import apiClient from "./client";
import {
  triggerScraping,
  getJobStatus,
  TriggerScrapingRequest,
} from "./scraping";
import { Element } from "./elements";

vi.mock("./client", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockedApiClient = vi.mocked(apiClient);

describe("scraping API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("triggerScraping", () => {
    it("should trigger scraping with required url", async () => {
      const request: TriggerScrapingRequest = {
        url: "https://example.com",
      };

      const mockResponse = {
        jobId: "job-123",
        status: "PENDING",
        startedAt: "2024-01-01T00:00:00Z",
      };

      mockedApiClient.post.mockResolvedValue({ data: mockResponse });

      const result = await triggerScraping(request);

      expect(mockedApiClient.post).toHaveBeenCalledWith(
        "/scraping/trigger",
        request
      );
      expect(result).toEqual(mockResponse);
    });

    it("should trigger scraping with optional params", async () => {
      const request: TriggerScrapingRequest = {
        url: "https://example.com",
        maxPages: 5,
        scrollDelay: 2000,
        timeout: 30000,
      };

      const mockResponse = {
        jobId: "job-123",
        status: "PENDING",
        startedAt: "2024-01-01T00:00:00Z",
      };

      mockedApiClient.post.mockResolvedValue({ data: mockResponse });

      const result = await triggerScraping(request);

      expect(mockedApiClient.post).toHaveBeenCalledWith(
        "/scraping/trigger",
        request
      );
      expect(result).toEqual(mockResponse);
    });

    it("should handle errors", async () => {
      const request: TriggerScrapingRequest = {
        url: "https://example.com",
      };

      const error = new Error("Failed to trigger scraping");
      mockedApiClient.post.mockRejectedValue(error);

      await expect(triggerScraping(request)).rejects.toThrow(
        "Failed to trigger scraping"
      );
    });
  });

  describe("getJobStatus", () => {
    it("should fetch job status and elements", async () => {
      const jobId = "job-123";
      const mockResponse = {
        job: {
          id: jobId,
          status: "RUNNING" as const,
          startedAt: "2024-01-01T00:00:00Z",
          completedAt: null,
          elementsCount: 2,
          errors: null,
        },
        elements: [
          {
            id: "1",
            title: "Element 1",
            price: 100,
            location: "Location 1",
            url: "https://example.com/1",
            metadata: {},
            scrapedAt: "2024-01-01T00:00:00Z",
            createdAt: "2024-01-01T00:00:00Z",
          },
        ] as Element[],
      };

      mockedApiClient.get.mockResolvedValue({ data: mockResponse });

      const result = await getJobStatus(jobId);

      expect(mockedApiClient.get).toHaveBeenCalledWith(
        `/scraping/status/${jobId}`
      );
      expect(result).toEqual(mockResponse);
    });

    it("should handle errors", async () => {
      const jobId = "job-123";
      const error = new Error("Job not found");
      mockedApiClient.get.mockRejectedValue(error);

      await expect(getJobStatus(jobId)).rejects.toThrow("Job not found");
    });
  });
});
