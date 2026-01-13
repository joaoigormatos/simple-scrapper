import { Controller, Post, Get, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ScrapingService } from './scraping.service';
import { TriggerScrapingDto } from './dto/trigger-scraping.dto';

@Controller('scraping')
export class ScrapingController {
  constructor(private readonly scrapingService: ScrapingService) {}

  @Post('trigger')
  @HttpCode(HttpStatus.ACCEPTED)
  triggerScraping(@Body() dto: TriggerScrapingDto) {
    return this.scrapingService.triggerScraping(dto);
  }

  @Get('status/:jobId')
  getJobStatus(@Param('jobId') jobId: string) {
    return this.scrapingService.getJobStatus(jobId);
  }
}
