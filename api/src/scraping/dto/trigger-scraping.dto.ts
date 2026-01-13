import { IsUrl, IsOptional, IsNumber, Min } from "class-validator";

export class TriggerScrapingDto {
  @IsUrl()
  url: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxPages?: number;

  @IsOptional()
  @IsNumber()
  @Min(1000)
  scrollDelay?: number;

  @IsOptional()
  @IsNumber()
  @Min(5000)
  timeout?: number;
}
