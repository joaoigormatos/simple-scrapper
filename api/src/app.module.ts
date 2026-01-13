import { Module } from '@nestjs/common';
import { ElementsModule } from './elements/elements.module';
import { ScrapingModule } from './scraping/scraping.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule, ElementsModule, ScrapingModule],
})
export class AppModule {}
