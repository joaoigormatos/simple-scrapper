import { Element } from '../models/Element';

export interface WebScraper {
  navigateToPage(url: string): Promise<void>;
  extractData(): Promise<Element[]>;
  handlePagination(): Promise<boolean>;
  getCurrentUrl(): string;
}
