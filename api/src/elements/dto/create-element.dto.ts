import { IsString, IsOptional, IsNumber, IsUrl, IsObject } from 'class-validator';

export class CreateElementDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsNumber()
  price?: number;

  @IsOptional()
  @IsString()
  location?: string;

  @IsUrl()
  url: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
