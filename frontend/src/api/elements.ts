import apiClient from './client';

export interface Element {
  id: string;
  title: string;
  price: number | null;
  location: string | null;
  url: string;
  metadata: Record<string, any>;
  scrapedAt: string;
  createdAt: string;
}

export interface ElementsResponse {
  data: Element[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface FilterParams {
  title?: string;
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  page?: number;
  limit?: number;
  groupBy?: string;
}

export interface JobGroup {
  jobId: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  startedAt: string;
  completedAt: string | null;
  elementsCount: number;
  elements: Element[];
}

export const fetchElements = async (params?: FilterParams): Promise<ElementsResponse> => {
  const response = await apiClient.get<ElementsResponse>("/elements", { params });
  return response.data;
};

export const fetchElementsGroupedByJob = async (): Promise<JobGroup[]> => {
  const response = await apiClient.get<JobGroup[]>("/elements", {
    params: { groupBy: "job" },
  });
  return response.data;
};

export const fetchElement = async (id: string): Promise<Element> => {
  const response = await apiClient.get<Element>(`/elements/${id}`);
  return response.data;
};
