import { Module } from '@nestjs/common';
import { ScrapingService } from './scraping.service';
import { ScrapingController } from './scraping.controller';
import { ElementsModule } from '../elements/elements.module';
import { ScraperModule } from '../scraper/scraper.module';

@Module({
  imports: [ElementsModule, ScraperModule],
  controllers: [ScrapingController],
  providers: [ScrapingService],
})
export class ScrapingModule {}
