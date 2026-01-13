import { Page, Browser, BrowserContext } from "playwright";
import { WebScraper } from "../interfaces/WebScraper";
import { Element } from "../models/Element";
import { Logger } from "../utils/logger";
import { AutoDetector, DetectedSelectors } from "../utils/auto-detector";
import { retryWithBackoff } from "../utils/retry";

export interface AutoScraperConfig {
  baseUrl: string;
  scrollDelay?: number;
  maxPages?: number;
  timeout?: number;
}

export class AutoScraper implements WebScraper {
  private page: Page;
  private context: BrowserContext;
  private browser: Browser;
  private config: AutoScraperConfig;
  private logger: Logger;
  private currentUrl: string;
  private selectors: DetectedSelectors | null = null;

  constructor(
    page: Page,
    context: BrowserContext,
    browser: Browser,
    config: AutoScraperConfig
  ) {
    this.page = page;
    this.context = context;
    this.browser = browser;
    this.config = {
      scrollDelay: 1000,
      maxPages: 5,
      timeout: 15000,
      ...config,
    };
    this.logger = new Logger("AutoScraper");
    this.currentUrl = config.baseUrl;
  }

  async navigateToPage(url: string): Promise<void> {
    this.currentUrl = url;
    const timeout = this.config.timeout || 30000;

    await retryWithBackoff(
      async () => {
        await this.page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout,
        });
        await this.page.waitForTimeout(1000);

        await this.page.evaluate(() => {
          return new Promise((resolve) => {
            let lastHeight = document.body.scrollHeight;
            let scrollAttempts = 0;
            const maxScrollAttempts = 2;

            const scrollInterval = setInterval(() => {
              window.scrollTo(0, document.body.scrollHeight);
              scrollAttempts++;

              setTimeout(() => {
                const newHeight = document.body.scrollHeight;
                if (
                  newHeight === lastHeight ||
                  scrollAttempts >= maxScrollAttempts
                ) {
                  clearInterval(scrollInterval);
                  resolve(null);
                }
                lastHeight = newHeight;
              }, 500);
            }, 1000);
          });
        });
      },
      3,
      1000
    );

    this.logger.info(`Navigated to ${url}`);

    const detector = new AutoDetector(this.page);
    this.selectors = await detector.detectSelectors();

    this.logger.info("Detected selectors:", this.selectors);
  }

  async extractData(): Promise<Element[]> {
    await this.page.waitForTimeout(500);

    if (!this.selectors) {
      return await this.extractGenericData();
    }

    try {
      await this.page.waitForSelector(this.selectors.itemSelector, {
        timeout: 5000,
      });
    } catch (error) {
      this.logger.warn("Timeout waiting for selector, proceeding anyway");
    }

    const elements: Element[] = [];
    let items = await this.page.$$(this.selectors.itemSelector);

    if (items.length < 3 && this.selectors.itemSelector !== "body") {
      const alternativeSelectors = [
        "article",
        "[class*='card']",
        "[class*='item']",
        "li",
        "div[class*='product']",
      ];

      for (const altSelector of alternativeSelectors) {
        const altItems = await this.page.$$(altSelector);
        if (altItems.length > items.length) {
          items = altItems;
          this.selectors.itemSelector = altSelector;
          this.logger.info(`Switched to alternative selector: ${altSelector}`);
          break;
        }
      }
    }

    this.logger.info(
      `Found ${items.length} items using selector: ${this.selectors.itemSelector}`
    );

    for (const item of items) {
      try {
        let title = "";
        let url = this.currentUrl;

        if (this.selectors.titleSelector) {
          const titleSelectors = this.selectors.titleSelector.split(", ");
          for (const titleSel of titleSelectors) {
            const titleElement = await item.$(titleSel.trim());
            if (titleElement) {
              const titleText = await titleElement.textContent();
              if (titleText && titleText.trim()) {
                title = titleText.trim();
                break;
              }
            }
          }
        }

        if (!title || !title.trim()) {
          const allText = await item.textContent();
          if (allText && allText.trim().length > 5) {
            const lines = allText
              .trim()
              .split("\n")
              .filter((l) => l.trim() && l.trim().length > 3);
            title = lines[0] || allText.trim().substring(0, 200);
          } else {
            const ariaLabel = await item.getAttribute("aria-label");
            if (ariaLabel && ariaLabel.trim()) {
              title = ariaLabel.trim();
            } else {
              const dataTitle = await item.getAttribute("data-title");
              if (dataTitle && dataTitle.trim()) {
                title = dataTitle.trim();
              } else {
                const imgAlt = await item
                  .$eval("img", (img) => img.alt)
                  .catch(() => null);
                if (imgAlt && imgAlt.trim()) {
                  title = imgAlt.trim();
                } else if (allText && allText.trim().length > 3) {
                  title = allText.trim().substring(0, 100);
                } else {
                  continue;
                }
              }
            }
          }
        }

        if (this.selectors.linkSelector) {
          const linkSelectors = this.selectors.linkSelector.split(", ");
          for (const linkSel of linkSelectors) {
            const linkElement = await item.$(linkSel.trim());
            if (linkElement) {
              const href = await linkElement.getAttribute("href");
              if (href && href.trim()) {
                url = href.startsWith("http")
                  ? href
                  : new URL(href, this.currentUrl).toString();
                break;
              }
            }
          }

          if (url === this.currentUrl) {
            const dataHref = await item.getAttribute("data-href");
            const dataUrl = await item.getAttribute("data-url");
            const onClick = await item.getAttribute("onclick");

            if (dataHref) {
              url = dataHref.startsWith("http")
                ? dataHref
                : new URL(dataHref, this.currentUrl).toString();
            } else if (dataUrl) {
              url = dataUrl.startsWith("http")
                ? dataUrl
                : new URL(dataUrl, this.currentUrl).toString();
            } else if (onClick) {
              const urlMatch = onClick.match(/['"](https?:\/\/[^'"]+)['"]/);
              if (urlMatch) {
                url = urlMatch[1];
              }
            } else {
              const parentLink = await item.evaluate((el) => {
                const parent = el.closest("a");
                return parent ? parent.getAttribute("href") : null;
              });
              if (parentLink) {
                url = parentLink.startsWith("http")
                  ? parentLink
                  : new URL(parentLink, this.currentUrl).toString();
              } else {
                url = `${this.currentUrl}#${this.generateId(
                  this.currentUrl,
                  title
                )}`;
              }
            }
          }
        }

        let price: number | undefined;
        if (this.selectors.priceSelector) {
          const priceElement = await item.$(this.selectors.priceSelector);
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
        if (this.selectors.locationSelector) {
          const locationElement = await item.$(this.selectors.locationSelector);
          if (locationElement) {
            const locationText = await locationElement.textContent();
            if (locationText) {
              location = locationText.trim();
            }
          }
        }

        if (!title || title.trim().length < 3) {
          continue;
        }

        if (url === this.currentUrl || !url || url.trim() === "") {
          url = `${this.currentUrl}#item-${this.generateId(
            this.currentUrl,
            title
          )}`;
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

  private async extractGenericData(): Promise<Element[]> {
    const elements: Element[] = [];
    const detector = new AutoDetector(this.page);

    const links = await detector.extractAllLinks();
    const textItems = await detector.extractAllTextContent();

    const processedUrls = new Set<string>();

    const allLinksWithText = await this.page.$$eval("a[href]", (anchors) => {
      return anchors.map((a) => ({
        text: a.textContent?.trim() || "",
        url: (a as HTMLAnchorElement).href,
      }));
    });

    for (const linkItem of allLinksWithText) {
      if (
        linkItem.url &&
        linkItem.text &&
        !processedUrls.has(linkItem.url) &&
        linkItem.url.startsWith("http")
      ) {
        processedUrls.add(linkItem.url);
        const id = this.generateId(linkItem.url, linkItem.text);
        const element = new Element(
          id,
          linkItem.text,
          linkItem.url,
          new Date()
        );
        elements.push(element);
      }
    }

    for (const item of textItems) {
      if (item.url && !processedUrls.has(item.url)) {
        processedUrls.add(item.url);
        const id = this.generateId(item.url, item.text);
        const element = new Element(id, item.text, item.url, new Date());
        elements.push(element);
      }
    }

    for (const link of links) {
      if (!processedUrls.has(link) && link.startsWith("http")) {
        processedUrls.add(link);
        const linkText = link.split("/").pop() || link;
        const id = this.generateId(link, linkText);
        const element = new Element(id, linkText, link, new Date());
        elements.push(element);
      }
    }

    return elements;
  }

  async handlePagination(): Promise<boolean> {
    if (this.selectors?.paginationSelector) {
      try {
        const nextButton = await this.page.$(this.selectors.paginationSelector);
        if (!nextButton) {
          return await this.handleInfiniteScroll();
        }

        const isDisabled = await nextButton.isDisabled().catch(() => false);
        if (isDisabled) {
          return false;
        }

        await nextButton.click();
        await this.page.waitForTimeout(this.config.scrollDelay || 1000);
        await this.page.waitForSelector(this.selectors.itemSelector, {
          timeout: this.config.timeout || 15000,
        });

        return true;
      } catch (error) {
        this.logger.warn("Pagination failed", error);
        return await this.handleInfiniteScroll();
      }
    }

    return await this.handleInfiniteScroll();
  }

  private async handleInfiniteScroll(): Promise<boolean> {
    const scrollDelay = this.config.scrollDelay || 1000;

    const previousHeight = await this.page.evaluate(
      () => document.body.scrollHeight
    );

    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });

    await this.page.waitForTimeout(scrollDelay);

    await this.page.evaluate(() => {
      window.scrollBy(0, -100);
      window.scrollTo(0, document.body.scrollHeight);
    });

    await this.page.waitForTimeout(scrollDelay / 2);

    const currentHeight = await this.page.evaluate(
      () => document.body.scrollHeight
    );

    const itemCountBefore = await this.page
      .$$(this.selectors?.itemSelector || "body")
      .then((items) => items.length);

    if (currentHeight === previousHeight) {
      await this.page.evaluate(() => {
        window.scrollTo(0, 0);
        window.scrollTo(0, document.body.scrollHeight);
      });
      await this.page.waitForTimeout(scrollDelay);

      const itemCountAfter = await this.page
        .$$(this.selectors?.itemSelector || "body")
        .then((items) => items.length);

      return itemCountAfter > itemCountBefore;
    }

    return true;
  }

  getCurrentUrl(): string {
    return this.currentUrl;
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
