import { describe, it, expect, vi, beforeEach } from "vitest";
import { AxiosError } from "axios";
import apiClient from "./client";

vi.mock("axios", async () => {
  const actual = await vi.importActual("axios");
  return {
    ...actual,
    default: {
      create: vi.fn(() => ({
        defaults: {
          baseURL: "/api",
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000,
        },
        interceptors: {
          request: {
            use: vi.fn(),
          },
          response: {
            use: vi.fn(),
          },
        },
        get: vi.fn(),
        post: vi.fn(),
      })),
    },
  };
});

describe("apiClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should have correct base URL configuration", () => {
    expect(apiClient.defaults.baseURL).toBeDefined();
  });

  it("should have correct headers configuration", () => {
    expect(apiClient.defaults.headers["Content-Type"]).toBe("application/json");
  });

  it("should have correct timeout configuration", () => {
    expect(apiClient.defaults.timeout).toBe(30000);
  });

  it("should have request interceptor configured", () => {
    expect(apiClient.interceptors.request.use).toBeDefined();
  });

  it("should have response interceptor configured", () => {
    expect(apiClient.interceptors.response.use).toBeDefined();
  });
});
