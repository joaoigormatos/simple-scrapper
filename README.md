# Generic Web Scraping System

A complete web scraping system composed of two main projects: NestJS API with integrated scraper and React frontend.

## Project Structure

```ini
scrapper/
├── api/              # NestJS API with integrated scraper module
│   ├── src/
│   │   ├── scraper/  # Scraper framework (integrated as NestJS module)
│   │   ├── elements/ # Elements CRUD endpoints
│   │   ├── scraping/ # Scraping job management
│   │   └── prisma/   # Database service
│   └── prisma/       # Database schema and migrations
└── frontend/         # React frontend with SWR
```

## Features

- **Abstract Scraping Framework**: Interface-based design allowing multiple scraper implementations
- **Auto-Detection**: Automatically detects selectors for unknown websites
- **Configurable Scraping**: Support for explicit selector configuration for known sites
- **Job Management**: Track scraping jobs with status, elements count, and real-time updates
- **Element Grouping**: View scraped elements grouped by scraping job
- **Real-time Updates**: Frontend displays elements as they are scraped
- **Optimized Performance**: Fast scraping with configurable delays and timeouts

## Prerequisites

- Node.js 18+
- Docker and Docker Compose
- npm or yarn

## Setup and Execution

### 1. API

```bash
cd api

# Copy environment file
cp .env.example .env

# Start PostgreSQL database
docker-compose up -d

# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Start development server
npm run start:dev
```

The API will be available at `http://localhost:3000`

**Environment Variables** (`.env`):

```env
DATABASE_URL=postgresql://scrapper:scrapper123@localhost:4421/scrapper_db?schema=public
PORT=3000
```

### 2. Frontend

```bash
cd frontend

# Copy environment file
cp .env.example .env

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

**Environment Variables** (`.env`):

```env
VITE_API_URL=http://localhost:3000
```

## API Endpoints

### Elements

- `GET /elements` - List elements with pagination and filters
   - Query params: `page`, `limit`, `title`, `minPrice`, `maxPrice`, `location`, `groupBy`
   - `groupBy=job` - Returns elements grouped by scraping job

- `GET /elements/:id` - Get element details
- `POST /elements` - Create element
- `PATCH /elements/:id` - Update element
- `DELETE /elements/:id` - Delete element

### Scraping

- `POST /scraping/trigger` - Start scraping job
   - Body: `{ url: string, maxPages?: number, scrollDelay?: number, timeout?: number }`
   - Returns: `{ jobId: string }`

- `GET /scraping/status/:jobId` - Get job status and scraped elements
   - Returns: `{ job: ScrapingJob, elements: Element[] }`

## Scraping Framework

The system implements an abstract scraping framework following the interface pattern:

### Interface

```typescript
export interface WebScraper {
  navigateToPage(url: string): Promise<void>;
  extractData(): Promise<Element[]>;
  handlePagination(): Promise<boolean>;
  getCurrentUrl(): string;
}
```

### Implementations

1. **AutoScraper** - Automatically detects selectors for unknown websites
2. **ElementScraper** - Requires explicit selector configuration for known sites

### Runner

Simple runner function that uses the interface:

```typescript
export async function run(scraper: WebScraper, url: string): Promise<Element[]>
```

The `ScraperService` provides a more robust runner with browser management, pagination loops, and callbacks.

## Database Schema

- **Element**: Generic model for scraped data
   - Fields: `id`, `title`, `price`, `location`, `url`, `metadata`, `scrapedAt`, `jobId`
   - Unique constraint: `[url, jobId]` (allows same URL in different jobs)

- **ScrapingJob**: Tracks scraping execution
   - Fields: `id`, `status`, `startedAt`, `completedAt`, `elementsCount`, `errors`
   - Status: `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`

## Answers to Assessment Questions

### 1. Scraper that worked starts failing. How to debug and stabilize?

When a scraper that was working starts failing, I first check what changed in the DOM using Playwright Inspector to compare the HTML before and after. I implement fallback selectors using multiple strategies - data-attributes, classes, IDs - so if one fails, others can still work. I add detailed logging at each step of extraction so I can see exactly where it's breaking. I also capture automatic screenshots when failures happen for visual analysis. I use retry logic with exponential backoff to handle temporary instabilities that might be network-related. Over time, I monitor error patterns and adjust timeouts dynamically based on how the site actually behaves.

### 2. Playwright tests pass locally but fail in CI. What to investigate?

When tests pass locally but fail in CI, I check for environment differences first - things like headless mode, available fonts, screen resolution. I test with slower network conditions since CI environments can be slower. I verify if external resources like CDNs or APIs are actually accessible from the CI environment. I compare Playwright and browser versions between local and CI. I add screenshots and videos in CI for visual debugging since I can't see what's happening. I adjust timeouts to be more generous in slower environments. I also check for timezone or locale differences that might affect how things render.

### 3. How to approach bot detection ethically and technically?

Ethically, I respect robots.txt, implement appropriate rate limiting, and avoid overloading servers. Technically, I use realistic headers like User-Agent and Accept-Language. I implement random delays between requests to avoid obvious patterns. I rotate user agents when necessary. I simulate human behavior with mouse movements and scroll actions. I try to avoid obvious automation patterns. For sites that still block, I might consider using proxies, but only while respecting their terms of service.

### 4. What would you refactor/improve if you had more time?

If I had more time, I'd implement a queue system like Bull or BullMQ to process multiple jobs efficiently. I'd add caching to avoid unnecessary re-scraping of the same data. I'd implement incremental updates instead of doing complete re-scraping every time. I'd add a notification system for when data changes. I'd implement proxy rotation if needed. I'd add monitoring and alerting with tools like Sentry or Prometheus. I'd improve error handling with more sophisticated retry policies. And I'd add more comprehensive automated tests to catch issues earlier.

### 5. How would you scale to 100+ sites?

To scale to 100+ sites, I'd create a system where we could create the site configuration via interface using a generic approach. This would allow non-developers to add new sites through a web UI where they can define selectors, pagination rules, and extraction logic without touching code. I'd use a strategy pattern where each site type has its own specific implementation, but the configuration would be stored in a database and managed through the interface. I'd implement distributed processing with separate workers that can handle different sites in parallel. I'd centralize error tracking and logging so I can see what's happening across all sites. I'd create a monitoring dashboard to see the status of each site. I'd implement a job prioritization system. And I'd add a versioning system for configurations so when sites change, we can track what changed and roll back if needed.

## Technologies Used

- **Scraper**: TypeScript, Playwright
- **API**: NestJS, Prisma, PostgreSQL
- **Frontend**: React, TypeScript, Vite, SWR, Axios

## Architecture Highlights

- **Modular Design**: Scraper integrated as NestJS module for better type safety
- **Abstract Framework**: Interface-based design allows easy extension with new scrapers
- **Real-time Updates**: Incremental element saving with job status tracking
- **Performance Optimized**: Configurable delays (default 1-2s) for fast scraping
- **Error Handling**: Automatic screenshots, retry logic, and comprehensive error tracking
