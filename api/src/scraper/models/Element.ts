export class Element {
  id: string;
  title: string;
  price?: number;
  location?: string;
  url: string;
  scrapedAt: Date;
  metadata: Record<string, any>;

  constructor(
    id: string,
    title: string,
    url: string,
    scrapedAt: Date,
    price?: number,
    location?: string,
    metadata?: Record<string, any>
  ) {
    this.id = id;
    this.title = title;
    this.url = url;
    this.scrapedAt = scrapedAt;
    this.price = price;
    this.location = location;
    this.metadata = metadata || {};
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      price: this.price,
      location: this.location,
      url: this.url,
      scrapedAt: this.scrapedAt.toISOString(),
      metadata: this.metadata,
    };
  }
}
