import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { chromium, Browser, BrowserContext, Page } from "playwright";
import { ElementScraper, ScraperConfig } from "./scrapers/ElementScraper";
import { AutoScraper, AutoScraperConfig } from "./scrapers/AutoScraper";
import { WebScraper } from "./interfaces/WebScraper";
import { Element } from "./models/Element";
import { Logger } from "./utils/logger";

export interface RunnerConfig {
  headless?: boolean;
  screenshotOnError?: boolean;
  screenshotPath?: string;
}

@Injectable()
export class ScraperService implements OnModuleDestroy {
  private logger: Logger;
  private activeBrowsers: Browser[] = [];

  constructor() {
    this.logger = new Logger("ScraperService");
  }

  async runAutoScraping(
    config: AutoScraperConfig,
    runnerConfig: RunnerConfig = {},
    onElementsExtracted?: (elements: Element[]) => Promise<void>
  ): Promise<Element[]> {
    const {
      headless = true,
      screenshotOnError = true,
      screenshotPath = "./screenshots",
    } = runnerConfig;

    let browser: Browser | null = null;
    let context: BrowserContext | null = null;
    let page: Page | null = null;

    try {
      browser = await chromium.launch({ headless });
      this.activeBrowsers.push(browser);

      context = await browser.newContext({
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      });
      page = await context.newPage();

      const scraper = new AutoScraper(page, context, browser, config);

      const allElements: Element[] = [];
      const startUrl = config.baseUrl;

      this.logger.info(`Starting auto scrape from ${startUrl}`);

      await scraper.navigateToPage(startUrl);

      let pageCount = 0;
      const maxPages = config.maxPages || 5;

      while (pageCount < maxPages) {
        await page.waitForTimeout(500);

        const elements = await scraper.extractData();

        const uniqueElements = elements.filter(
          (el, index, self) =>
            index ===
            self.findIndex((e) => e.url === el.url && e.title === el.title)
        );

        allElements.push(...uniqueElements);

        this.logger.info(
          `Extracted ${uniqueElements.length} unique elements (total: ${allElements.length})`
        );

        if (onElementsExtracted && uniqueElements.length > 0) {
          await onElementsExtracted(uniqueElements);
        }

        if (uniqueElements.length === 0 && pageCount > 0) {
          this.logger.info("No new elements found, stopping");
          break;
        }

        const hasMore = await scraper.handlePagination();
        if (!hasMore) {
          this.logger.info("No more pages to scrape");
          break;
        }

        pageCount++;
      }

      this.logger.info(
        `Auto scraping completed. Total elements: ${allElements.length}`
      );

      return allElements;
    } catch (error) {
      this.logger.error("Auto scraping failed", error);

      if (screenshotOnError && page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const filename = `${screenshotPath}/error-${timestamp}.png`;
        try {
          await page.screenshot({ path: filename, fullPage: true });
          this.logger.info(`Error screenshot saved to ${filename}`);
        } catch (screenshotError) {
          this.logger.error("Failed to save error screenshot", screenshotError);
        }
      }

      throw error;
    } finally {
      if (browser) {
        const index = this.activeBrowsers.indexOf(browser);
        if (index > -1) {
          this.activeBrowsers.splice(index, 1);
        }
        await browser.close();
      }
    }
  }

  async runScraping(
    config: ScraperConfig,
    runnerConfig: RunnerConfig = {}
  ): Promise<Element[]> {
    const {
      headless = true,
      screenshotOnError = true,
      screenshotPath = "./screenshots",
    } = runnerConfig;

    let browser: Browser | null = null;
    let context: BrowserContext | null = null;
    let page: Page | null = null;

    try {
      browser = await chromium.launch({ headless });
      this.activeBrowsers.push(browser);

      context = await browser.newContext({
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      });
      page = await context.newPage();

      const scraper = new ElementScraper(page, context, browser, config);

      const allElements: Element[] = [];
      const startUrl = config.baseUrl;

      this.logger.info(`Starting scrape from ${startUrl}`);

      await scraper.navigateToPage(startUrl);

      let pageCount = 0;
      const maxPages = config.maxPages || 50;

      while (pageCount < maxPages) {
        const elements = await scraper.extractData();
        allElements.push(...elements);

        this.logger.info(
          `Extracted ${elements.length} elements (total: ${allElements.length})`
        );

        const hasMore = await scraper.handlePagination();
        if (!hasMore) {
          this.logger.info("No more pages to scrape");
          break;
        }

        pageCount++;
      }

      this.logger.info(
        `Scraping completed. Total elements: ${allElements.length}`
      );

      return allElements;
    } catch (error) {
      this.logger.error("Scraping failed", error);

      if (screenshotOnError && page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const filename = `${screenshotPath}/error-${timestamp}.png`;
        try {
          await page.screenshot({ path: filename, fullPage: true });
          this.logger.info(`Error screenshot saved to ${filename}`);
        } catch (screenshotError) {
          this.logger.error("Failed to save error screenshot", screenshotError);
        }
      }

      throw error;
    } finally {
      if (browser) {
        const index = this.activeBrowsers.indexOf(browser);
        if (index > -1) {
          this.activeBrowsers.splice(index, 1);
        }
        await browser.close();
      }
    }
  }

  async onModuleDestroy() {
    for (const browser of this.activeBrowsers) {
      try {
        await browser.close();
      } catch (error) {
        this.logger.error("Error closing browser", error);
      }
    }
    this.activeBrowsers = [];
  }
}
