import apiClient from './client';
import { Element } from './elements';

export interface TriggerScrapingRequest {
  url: string;
  maxPages?: number;
  scrollDelay?: number;
  timeout?: number;
}

export interface ScrapingJob {
  jobId: string;
  status: string;
  startedAt: string;
}

export interface ScrapingJobInfo {
  id: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startedAt: string;
  completedAt: string | null;
  elementsCount: number;
  errors: any;
}

export interface ScrapingJobStatus {
  job: ScrapingJobInfo;
  elements: Element[];
}

export const triggerScraping = async (data: TriggerScrapingRequest): Promise<ScrapingJob> => {
  const response = await apiClient.post<ScrapingJob>('/scraping/trigger', data);
  return response.data;
};

export const getJobStatus = async (jobId: string): Promise<ScrapingJobStatus> => {
  const response = await apiClient.get<ScrapingJobStatus>(`/scraping/status/${jobId}`);
  return response.data;
};
