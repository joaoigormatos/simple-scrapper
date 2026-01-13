import { Page, Browser, BrowserContext } from "playwright";
import { WebScraper } from "../interfaces/WebScraper";
import { Element } from "../models/Element";
import { Logger } from "../utils/logger";
import { retryWithBackoff } from "../utils/retry";

export interface ScraperConfig {
  baseUrl: string;
  itemSelector: string;
  titleSelector: string;
  priceSelector?: string;
  locationSelector?: string;
  linkSelector: string;
  paginationSelector?: string;
  scrollDelay?: number;
  maxPages?: number;
  timeout?: number;
}

export class ElementScraper implements WebScraper {
  private page: Page;
  private context: BrowserContext;
  private browser: Browser;
  private config: ScraperConfig;
  private logger: Logger;
  private currentUrl: string;

  constructor(
    page: Page,
    context: BrowserContext,
    browser: Browser,
    config: ScraperConfig
  ) {
    this.page = page;
    this.context = context;
    this.browser = browser;
    this.config = {
      scrollDelay: 2000,
      maxPages: 10,
      timeout: 30000,
      ...config,
    };
    this.logger = new Logger("ElementScraper");
    this.currentUrl = config.baseUrl;
  }

  async navigateToPage(url: string): Promise<void> {
    this.currentUrl = url;
    const timeout = this.config.timeout || 30000;

    await retryWithBackoff(
      async () => {
        await this.page.goto(url, {
          waitUntil: "networkidle",
          timeout,
        });
        await this.page.waitForSelector(this.config.itemSelector, {
          timeout: timeout,
        });
      },
      3,
      1000
    );

    this.logger.info(`Navigated to ${url}`);
  }

  async extractData(): Promise<Element[]> {
    const elements: Element[] = [];
    const items = await this.page.$$(this.config.itemSelector);

    this.logger.info(`Found ${items.length} items on page`);

    for (const item of items) {
      try {
        const titleElement = await item.$(this.config.titleSelector);
        if (!titleElement) continue;

        const title = await titleElement.textContent();
        if (!title || !title.trim()) continue;

        let url = this.config.baseUrl;
        const linkElement = await item.$(this.config.linkSelector);
        if (linkElement) {
          const href = await linkElement.getAttribute("href");
          if (href) {
            url = href.startsWith("http")
              ? href
              : new URL(href, this.config.baseUrl).toString();
          }
        }

        let price: number | undefined;
        if (this.config.priceSelector) {
          const priceElement = await item.$(this.config.priceSelector);
          if (priceElement) {
            const priceText = await priceElement.textContent();
            if (priceText) {
              const cleaned = priceText
                .replace(/[^\d.,]/g, "")
                .replace(",", ".");
              const parsed = parseFloat(cleaned);
              if (!isNaN(parsed)) {
                price = parsed;
              }
            }
          }
        }

        let location: string | undefined;
        if (this.config.locationSelector) {
          const locationElement = await item.$(this.config.locationSelector);
          if (locationElement) {
            const locationText = await locationElement.textContent();
            if (locationText) {
              location = locationText.trim();
            }
          }
        }

        const id = this.generateId(url, title);
        const element = new Element(
          id,
          title.trim(),
          url,
          new Date(),
          price,
          location
        );

        elements.push(element);
      } catch (error) {
        this.logger.warn("Failed to extract item", error);
      }
    }

    return elements;
  }

  async handlePagination(): Promise<boolean> {
    if (!this.config.paginationSelector) {
      return await this.handleInfiniteScroll();
    }

    try {
      const nextButton = await this.page.$(this.config.paginationSelector);
      if (!nextButton) {
        return false;
      }

      const isDisabled = await nextButton.isDisabled().catch(() => false);
      if (isDisabled) {
        return false;
      }

      await nextButton.click();
      await this.page.waitForTimeout(this.config.scrollDelay || 2000);
      await this.page.waitForSelector(this.config.itemSelector, {
        timeout: this.config.timeout || 30000,
      });

      return true;
    } catch (error) {
      this.logger.warn("Pagination failed", error);
      return false;
    }
  }

  private async handleInfiniteScroll(): Promise<boolean> {
    const maxPages = this.config.maxPages || 10;
    const scrollDelay = this.config.scrollDelay || 2000;

    const previousHeight = await this.page.evaluate(
      () => document.body.scrollHeight
    );
    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });

    await this.page.waitForTimeout(scrollDelay);

    const currentHeight = await this.page.evaluate(
      () => document.body.scrollHeight
    );

    if (currentHeight === previousHeight) {
      return false;
    }

    return true;
  }

  getCurrentUrl(): string {
    return this.currentUrl;
  }

  async captureScreenshot(filename: string): Promise<void> {
    try {
      await this.page.screenshot({ path: filename, fullPage: true });
      this.logger.info(`Screenshot saved to ${filename}`);
    } catch (error) {
      this.logger.error("Failed to capture screenshot", error);
    }
  }

  private generateId(url: string, title: string): string {
    const combined = `${url}-${title}`;
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  async close(): Promise<void> {
    await this.browser.close();
  }
}
