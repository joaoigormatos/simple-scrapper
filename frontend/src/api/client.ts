import axios, { AxiosError, AxiosResponse } from "axios";

const API_BASE_URL = (import.meta.env?.VITE_API_URL as string) || "/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      const status = error.response.status;
      const message =
        (error.response.data as any)?.message ||
        error.message ||
        "An error occurred";

      if (status === 404) {
        console.error("Resource not found:", error.config?.url);
      } else if (status >= 500) {
        console.error("Server error:", message);
      } else if (status === 401) {
        console.error("Unauthorized access");
      }

      return Promise.reject({
        ...error,
        message,
        status,
      });
    } else if (error.request) {
      console.error("Network error: No response received from server");
      return Promise.reject({
        ...error,
        message: "Network error. Please check your connection.",
      });
    } else {
      console.error("Request setup error:", error.message);
      return Promise.reject(error);
    }
  }
);

export default apiClient;
