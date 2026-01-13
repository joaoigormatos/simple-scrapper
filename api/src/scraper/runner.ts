import { WebScraper } from "./interfaces/WebScraper";
import { Element } from "./models/Element";

export async function run(scraper: WebScraper, url: string): Promise<Element[]> {
  await scraper.navigateToPage(url);
  const data = await scraper.extractData();
  return data;
}
