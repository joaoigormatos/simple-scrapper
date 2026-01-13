import { Page } from "playwright";

export interface DetectedSelectors {
  itemSelector: string;
  titleSelector: string;
  linkSelector: string;
  priceSelector?: string;
  locationSelector?: string;
  paginationSelector?: string;
}

export class AutoDetector {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async detectSelectors(): Promise<DetectedSelectors> {
    const selectors: DetectedSelectors = {
      itemSelector: "",
      titleSelector: "",
      linkSelector: "",
    };

    const commonItemSelectors = [
      "article",
      "[class*='card']",
      "[class*='item']",
      "[class*='product']",
      "[class*='listing']",
      "[class*='result']",
      "[class*='entry']",
      "[class*='post']",
      "[data-testid*='card']",
      "[data-testid*='item']",
      "[data-testid*='product']",
      "[data-testid*='result']",
      "li[class*='item']",
      "li[class*='product']",
      "div[class*='item']",
      "div[class*='product']",
      "div[class*='card']",
      ".product",
      ".card",
      ".item",
      ".listing",
      "[role='article']",
      "[role='listitem']",
    ];

    let bestSelector = "";
    let maxCount = 0;

    for (const selector of commonItemSelectors) {
      try {
        const count = await this.page
          .$$(selector)
          .then((items) => items.length);
        if (count >= 3 && count > maxCount) {
          maxCount = count;
          bestSelector = selector;
        }
      } catch (error) {
        continue;
      }
    }

    if (bestSelector) {
      selectors.itemSelector = bestSelector;
    } else {
      const bodyChildren = await this.page.$$eval("body > *", (elements) => {
        return elements.filter((el) => {
          const children = el.querySelectorAll("*");
          return children.length >= 3 && children.length <= 100;
        }).length;
      });

      if (bodyChildren > 0) {
        selectors.itemSelector = "body > *";
      } else {
        selectors.itemSelector = "body";
      }
    }

    const titleSelectors = [
      "h1",
      "h2",
      "h3",
      "h4",
      "[class*='title']",
      "[class*='heading']",
      "[class*='name']",
      "[class*='headline']",
      "a",
      "[data-title]",
      "[aria-label]",
    ];

    let bestTitleSelector = "";
    let maxTitleCount = 0;

    for (const selector of titleSelectors) {
      try {
        const elements = await this.page.$$(
          `${selectors.itemSelector} ${selector}`
        );
        if (elements.length > maxTitleCount) {
          maxTitleCount = elements.length;
          bestTitleSelector = selector;
        }
      } catch (error) {
        continue;
      }
    }

    if (bestTitleSelector) {
      selectors.titleSelector = bestTitleSelector;
    } else {
      selectors.titleSelector = "h2, h3, h4, a, [class*='title']";
    }

    const linkSelectors = [
      "a",
      "[href]",
      "[class*='link']",
      "[class*='url']",
      "[data-href]",
      "[data-url]",
    ];

    let bestLinkSelector = "";
    let maxLinkCount = 0;

    for (const selector of linkSelectors) {
      try {
        const elements = await this.page.$$(
          `${selectors.itemSelector} ${selector}`
        );
        if (elements.length > maxLinkCount) {
          maxLinkCount = elements.length;
          bestLinkSelector = selector;
        }
      } catch (error) {
        continue;
      }
    }

    if (bestLinkSelector) {
      selectors.linkSelector = bestLinkSelector;
    } else {
      selectors.linkSelector = "a, [href]";
    }

    const pricePatterns = [
      "[class*='price']",
      "[class*='cost']",
      "[data-price]",
      "[class*='amount']",
      ".price",
      "[class*='currency']",
    ];

    for (const pattern of pricePatterns) {
      const elements = await this.page.$$(
        `${selectors.itemSelector} ${pattern}`
      );
      if (elements.length > 0) {
        selectors.priceSelector = pattern;
        break;
      }
    }

    const locationPatterns = [
      "[class*='location']",
      "[class*='address']",
      "[class*='city']",
      "[data-location]",
    ];

    for (const pattern of locationPatterns) {
      const elements = await this.page.$$(
        `${selectors.itemSelector} ${pattern}`
      );
      if (elements.length > 0) {
        selectors.locationSelector = pattern;
        break;
      }
    }

    const paginationSelectors = [
      "[class*='next']",
      "[class*='pagination'] a:last-child",
      "[aria-label*='next']",
      "a[rel='next']",
      "[class*='load-more']",
    ];

    for (const selector of paginationSelectors) {
      const element = await this.page.$(selector);
      if (element) {
        selectors.paginationSelector = selector;
        break;
      }
    }

    return selectors;
  }

  async extractAllLinks(): Promise<string[]> {
    const links = await this.page.$$eval("a[href]", (anchors) =>
      anchors.map((a) => (a as HTMLAnchorElement).href)
    );
    return links.filter((link) => link && !link.startsWith("javascript:"));
  }

  async extractAllTextContent(): Promise<{ text: string; url: string }[]> {
    const items: { text: string; url: string }[] = [];

    const headings = await this.page.$$("h1, h2, h3, h4");
    for (const heading of headings) {
      const text = await heading.textContent();
      const link = await heading.$("a");
      const href = link
        ? await link.getAttribute("href")
        : await heading.evaluate((el) => {
            const parent = el.closest("a");
            return parent ? parent.getAttribute("href") : null;
          });

      if (text && text.trim()) {
        items.push({
          text: text.trim(),
          url: href || "",
        });
      }
    }

    return items;
  }
}
