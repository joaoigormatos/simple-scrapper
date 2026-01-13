import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from './client';
import {
  fetchElements,
  fetchElementsGroupedByJob,
  fetchElement,
  Element,
  ElementsResponse,
  JobGroup,
} from './elements';

vi.mock('./client', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedApiClient = vi.mocked(apiClient);

describe('elements API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchElements', () => {
    it('should fetch elements with no params', async () => {
      const mockResponse: ElementsResponse = {
        data: [
          {
            id: '1',
            title: 'Test Element',
            price: 100,
            location: 'Test Location',
            url: 'https://example.com',
            metadata: {},
            scrapedAt: '2024-01-01T00:00:00Z',
            createdAt: '2024-01-01T00:00:00Z',
          },
        ],
        pagination: {
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        },
      };

      mockedApiClient.get.mockResolvedValue({ data: mockResponse });

      const result = await fetchElements();

      expect(mockedApiClient.get).toHaveBeenCalledWith('/elements', { params: undefined });
      expect(result).toEqual(mockResponse);
    });

    it('should fetch elements with filter params', async () => {
      const mockResponse: ElementsResponse = {
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      };

      const params = {
        title: 'test',
        minPrice: 10,
        maxPrice: 100,
        page: 1,
        limit: 20,
      };

      mockedApiClient.get.mockResolvedValue({ data: mockResponse });

      const result = await fetchElements(params);

      expect(mockedApiClient.get).toHaveBeenCalledWith('/elements', { params });
      expect(result).toEqual(mockResponse);
    });

    it('should handle errors', async () => {
      const error = new Error('Network error');
      mockedApiClient.get.mockRejectedValue(error);

      await expect(fetchElements()).rejects.toThrow('Network error');
    });
  });

  describe('fetchElementsGroupedByJob', () => {
    it('should fetch elements grouped by job', async () => {
      const mockResponse: JobGroup[] = [
        {
          jobId: 'job-1',
          status: 'COMPLETED',
          startedAt: '2024-01-01T00:00:00Z',
          completedAt: '2024-01-01T01:00:00Z',
          elementsCount: 2,
          elements: [
            {
              id: '1',
              title: 'Element 1',
              price: 100,
              location: 'Location 1',
              url: 'https://example.com/1',
              metadata: {},
              scrapedAt: '2024-01-01T00:00:00Z',
              createdAt: '2024-01-01T00:00:00Z',
            },
          ],
        },
      ];

      mockedApiClient.get.mockResolvedValue({ data: mockResponse });

      const result = await fetchElementsGroupedByJob();

      expect(mockedApiClient.get).toHaveBeenCalledWith('/elements', {
        params: { groupBy: 'job' },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should handle errors', async () => {
      const error = new Error('Network error');
      mockedApiClient.get.mockRejectedValue(error);

      await expect(fetchElementsGroupedByJob()).rejects.toThrow('Network error');
    });
  });

  describe('fetchElement', () => {
    it('should fetch single element by id', async () => {
      const mockElement: Element = {
        id: '1',
        title: 'Test Element',
        price: 100,
        location: 'Test Location',
        url: 'https://example.com',
        metadata: {},
        scrapedAt: '2024-01-01T00:00:00Z',
        createdAt: '2024-01-01T00:00:00Z',
      };

      mockedApiClient.get.mockResolvedValue({ data: mockElement });

      const result = await fetchElement('1');

      expect(mockedApiClient.get).toHaveBeenCalledWith('/elements/1');
      expect(result).toEqual(mockElement);
    });

    it('should handle errors', async () => {
      const error = new Error('Not found');
      mockedApiClient.get.mockRejectedValue(error);

      await expect(fetchElement('1')).rejects.toThrow('Not found');
    });
  });
});
