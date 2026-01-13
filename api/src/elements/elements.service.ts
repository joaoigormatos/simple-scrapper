import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateElementDto } from "./dto/create-element.dto";
import { UpdateElementDto } from "./dto/update-element.dto";
import { FilterElementDto } from "./dto/filter-element.dto";
import { Prisma, JobStatus } from "@prisma/client";

@Injectable()
export class ElementsService {
  constructor(private prisma: PrismaService) {}

  async create(createElementDto: CreateElementDto) {
    const existing = await this.prisma.element.findFirst({
      where: { url: createElementDto.url, jobId: null },
    });

    if (existing) {
      const element = await this.prisma.element.update({
        where: { id: existing.id },
        data: {
          title: createElementDto.title,
          price: createElementDto.price
            ? new Prisma.Decimal(createElementDto.price)
            : null,
          location: createElementDto.location,
          metadata: createElementDto.metadata || {},
          scrapedAt: new Date(),
        },
      });
      return this.formatElement(element);
    }

    const element = await this.prisma.element.create({
      data: {
        title: createElementDto.title,
        price: createElementDto.price
          ? new Prisma.Decimal(createElementDto.price)
          : null,
        location: createElementDto.location,
        url: createElementDto.url,
        metadata: createElementDto.metadata || {},
        scrapedAt: new Date(),
      },
    });
    return this.formatElement(element);
  }

  async findAll(filterDto: FilterElementDto) {
    const {
      page = 1,
      limit = 20,
      title,
      minPrice,
      maxPrice,
      location,
    } = filterDto;
    const skip = (page - 1) * limit;

    const where: Prisma.ElementWhereInput = {};

    if (title) {
      where.title = { contains: title, mode: "insensitive" };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = new Prisma.Decimal(minPrice);
      }
      if (maxPrice !== undefined) {
        where.price.lte = new Prisma.Decimal(maxPrice);
      }
    }

    if (location) {
      where.location = { contains: location, mode: "insensitive" };
    }

    const [elements, total] = await Promise.all([
      this.prisma.element.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scrapedAt: "desc" },
      }),
      this.prisma.element.count({ where }),
    ]);

    return {
      data: elements.map((e) => this.formatElement(e)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const element = await this.prisma.element.findUnique({
      where: { id },
    });

    if (!element) {
      throw new NotFoundException(`Element with ID ${id} not found`);
    }

    return this.formatElement(element);
  }

  async update(id: string, updateElementDto: UpdateElementDto) {
    const existing = await this.findOne(id);

    const updateData: Prisma.ElementUpdateInput = {};

    if (updateElementDto.title !== undefined) {
      updateData.title = updateElementDto.title;
    }
    if (updateElementDto.price !== undefined) {
      updateData.price = updateElementDto.price
        ? new Prisma.Decimal(updateElementDto.price)
        : null;
    }
    if (updateElementDto.location !== undefined) {
      updateData.location = updateElementDto.location;
    }
    if (updateElementDto.metadata !== undefined) {
      updateData.metadata = updateElementDto.metadata;
    }

    const element = await this.prisma.element.update({
      where: { id },
      data: updateData,
    });

    return this.formatElement(element);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.element.delete({ where: { id } });
    return { message: "Element deleted successfully" };
  }

  async createMany(elements: CreateElementDto[]) {
    const results = await Promise.all(
      elements.map((element) => this.create(element))
    );
    return results;
  }

  async createManyWithJobId(elements: CreateElementDto[], jobId: string) {
    const results = [];
    const processedUrls = new Set<string>();

    for (const element of elements) {
      if (!element.url || !element.title || element.title.trim().length < 3) {
        continue;
      }

      let uniqueUrl = element.url;
      let counter = 0;
      while (processedUrls.has(uniqueUrl)) {
        counter++;
        uniqueUrl = `${element.url}#${counter}`;
      }
      processedUrls.add(uniqueUrl);

      try {
        const result = await this.prisma.element.upsert({
          where: {
            url_jobId: {
              url: uniqueUrl,
              jobId: jobId,
            },
          },
          update: {
            title: element.title,
            price: element.price ? new Prisma.Decimal(element.price) : null,
            location: element.location,
            metadata: element.metadata || {},
            scrapedAt: new Date(),
            jobId: jobId,
          },
          create: {
            title: element.title,
            price: element.price ? new Prisma.Decimal(element.price) : null,
            location: element.location,
            url: uniqueUrl,
            metadata: element.metadata || {},
            scrapedAt: new Date(),
            jobId: jobId,
          },
        });
        results.push(result);
      } catch (error) {
        console.error(`Failed to save element with URL ${uniqueUrl}:`, error);
      }
    }

    return results.map((e) => this.formatElement(e));
  }

  async findByJobId(jobId: string) {
    const elements = await this.prisma.element.findMany({
      where: { jobId },
      orderBy: { scrapedAt: "desc" },
    });
    return elements.map((e) => this.formatElement(e));
  }

  async findAllGroupedByJob() {
    const elements = await this.prisma.element.findMany({
      where: {
        jobId: { not: null },
      },
      include: {
        job: true,
      },
      orderBy: { scrapedAt: "desc" },
    });

    const grouped = new Map<
      string,
      {
        jobId: string;
        status: JobStatus;
        startedAt: Date;
        completedAt: Date | null;
        elementsCount: number;
        elements: any[];
      }
    >();

    for (const element of elements) {
      if (!element.jobId || !element.job) continue;

      const jobId = element.jobId;
      if (!grouped.has(jobId)) {
        grouped.set(jobId, {
          jobId: jobId,
          status: element.job.status,
          startedAt: element.job.startedAt,
          completedAt: element.job.completedAt,
          elementsCount: element.job.elementsCount,
          elements: [],
        });
      }

      const group = grouped.get(jobId);
      if (group) {
        group.elements.push(this.formatElement(element));
      }
    }

    return Array.from(grouped.values()).sort(
      (a, b) => b.startedAt.getTime() - a.startedAt.getTime()
    );
  }

  private formatElement(element: any) {
    return {
      ...element,
      price: element.price ? parseFloat(element.price.toString()) : null,
    };
  }
}
