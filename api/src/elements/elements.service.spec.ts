import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { ElementsService } from "./elements.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateElementDto } from "./dto/create-element.dto";
import { UpdateElementDto } from "./dto/update-element.dto";
import { FilterElementDto } from "./dto/filter-element.dto";
import { Prisma } from "@prisma/client";

describe("ElementsService", () => {
  let service: ElementsService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    element: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      delete: jest.fn(),
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ElementsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ElementsService>(ElementsService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe("create", () => {
    it("should create a new element", async () => {
      const createElementDto: CreateElementDto = {
        title: "Test Element",
        url: "https://example.com",
        price: 100,
        location: "Test Location",
      };

      mockPrismaService.element.findFirst.mockResolvedValue(null);
      mockPrismaService.element.create.mockResolvedValue({
        id: "1",
        ...createElementDto,
        price: new Prisma.Decimal(100),
        metadata: {},
        scrapedAt: new Date(),
        createdAt: new Date(),
      });

      const result = await service.create(createElementDto);

      expect(mockPrismaService.element.findFirst).toHaveBeenCalledWith({
        where: { url: createElementDto.url, jobId: null },
      });
      expect(mockPrismaService.element.create).toHaveBeenCalled();
      expect(result).toHaveProperty("id");
      expect(result.title).toBe(createElementDto.title);
    });

    it("should update existing element when URL exists", async () => {
      const createElementDto: CreateElementDto = {
        title: "Updated Element",
        url: "https://example.com",
        price: 150,
      };

      const existingElement = {
        id: "1",
        url: "https://example.com",
        title: "Old Title",
      };

      mockPrismaService.element.findFirst.mockResolvedValue(existingElement);
      mockPrismaService.element.update.mockResolvedValue({
        ...existingElement,
        ...createElementDto,
        price: new Prisma.Decimal(150),
        scrapedAt: new Date(),
      });

      const result = await service.create(createElementDto);

      expect(mockPrismaService.element.findFirst).toHaveBeenCalled();
      expect(mockPrismaService.element.update).toHaveBeenCalled();
      expect(result.title).toBe(createElementDto.title);
    });
  });

  describe("findAll", () => {
    it("should return paginated elements", async () => {
      const filterDto: FilterElementDto = { page: 1, limit: 20 };
      const mockElements = [
        {
          id: "1",
          title: "Element 1",
          price: new Prisma.Decimal(100),
          url: "https://example.com/1",
          scrapedAt: new Date(),
        },
      ];

      mockPrismaService.element.findMany.mockResolvedValue(mockElements);
      mockPrismaService.element.count.mockResolvedValue(1);

      const result = await service.findAll(filterDto);

      expect(result).toHaveProperty("data");
      expect(result).toHaveProperty("pagination");
      expect(result.data).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });

    it("should filter by title", async () => {
      const filterDto: FilterElementDto = { title: "test" };
      mockPrismaService.element.findMany.mockResolvedValue([]);
      mockPrismaService.element.count.mockResolvedValue(0);

      await service.findAll(filterDto);

      expect(mockPrismaService.element.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            title: { contains: "test", mode: "insensitive" },
          }),
        })
      );
    });

    it("should filter by price range", async () => {
      const filterDto: FilterElementDto = { minPrice: 10, maxPrice: 100 };
      mockPrismaService.element.findMany.mockResolvedValue([]);
      mockPrismaService.element.count.mockResolvedValue(0);

      await service.findAll(filterDto);

      expect(mockPrismaService.element.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            price: expect.objectContaining({
              gte: expect.any(Object),
              lte: expect.any(Object),
            }),
          }),
        })
      );
    });

    it("should filter by location", async () => {
      const filterDto: FilterElementDto = { location: "New York" };
      mockPrismaService.element.findMany.mockResolvedValue([]);
      mockPrismaService.element.count.mockResolvedValue(0);

      await service.findAll(filterDto);

      expect(mockPrismaService.element.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            location: { contains: "New York", mode: "insensitive" },
          }),
        })
      );
    });
  });

  describe("findOne", () => {
    it("should return an element by id", async () => {
      const mockElement = {
        id: "1",
        title: "Test Element",
        price: new Prisma.Decimal(100),
        url: "https://example.com",
        scrapedAt: new Date(),
      };

      mockPrismaService.element.findUnique.mockResolvedValue(mockElement);

      const result = await service.findOne("1");

      expect(mockPrismaService.element.findUnique).toHaveBeenCalledWith({
        where: { id: "1" },
      });
      expect(result).toHaveProperty("id", "1");
    });

    it("should throw NotFoundException when element not found", async () => {
      mockPrismaService.element.findUnique.mockResolvedValue(null);

      await expect(service.findOne("999")).rejects.toThrow(NotFoundException);
    });
  });

  describe("update", () => {
    it("should update an element", async () => {
      const updateDto: UpdateElementDto = { title: "Updated Title" };
      const existingElement = {
        id: "1",
        title: "Old Title",
        price: new Prisma.Decimal(100),
        url: "https://example.com",
        scrapedAt: new Date(),
      };

      mockPrismaService.element.findUnique.mockResolvedValue(existingElement);
      mockPrismaService.element.update.mockResolvedValue({
        ...existingElement,
        ...updateDto,
      });

      const result = await service.update("1", updateDto);

      expect(mockPrismaService.element.update).toHaveBeenCalled();
      expect(result.title).toBe("Updated Title");
    });

    it("should throw NotFoundException when element not found", async () => {
      mockPrismaService.element.findUnique.mockResolvedValue(null);

      await expect(service.update("999", {})).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe("remove", () => {
    it("should delete an element", async () => {
      const mockElement = {
        id: "1",
        title: "Test Element",
        price: new Prisma.Decimal(100),
        url: "https://example.com",
        scrapedAt: new Date(),
      };

      mockPrismaService.element.findUnique.mockResolvedValue(mockElement);
      mockPrismaService.element.delete.mockResolvedValue(mockElement);

      const result = await service.remove("1");

      expect(mockPrismaService.element.delete).toHaveBeenCalledWith({
        where: { id: "1" },
      });
      expect(result).toHaveProperty("message");
    });

    it("should throw NotFoundException when element not found", async () => {
      mockPrismaService.element.findUnique.mockResolvedValue(null);

      await expect(service.remove("999")).rejects.toThrow(NotFoundException);
    });
  });

  describe("findByJobId", () => {
    it("should return elements by job ID", async () => {
      const mockElements = [
        {
          id: "1",
          title: "Element 1",
          price: new Prisma.Decimal(100),
          url: "https://example.com/1",
          jobId: "job-1",
          scrapedAt: new Date(),
        },
      ];

      mockPrismaService.element.findMany.mockResolvedValue(mockElements);

      const result = await service.findByJobId("job-1");

      expect(mockPrismaService.element.findMany).toHaveBeenCalledWith({
        where: { jobId: "job-1" },
        orderBy: { scrapedAt: "desc" },
      });
      expect(result).toHaveLength(1);
    });
  });

  describe("findAllGroupedByJob", () => {
    it("should return elements grouped by job", async () => {
      const mockElements = [
        {
          id: "1",
          title: "Element 1",
          price: new Prisma.Decimal(100),
          url: "https://example.com/1",
          jobId: "job-1",
          scrapedAt: new Date(),
          job: {
            id: "job-1",
            status: "COMPLETED",
            startedAt: new Date(),
            completedAt: new Date(),
            elementsCount: 1,
          },
        },
      ];

      mockPrismaService.element.findMany.mockResolvedValue(mockElements);

      const result = await service.findAllGroupedByJob();

      expect(mockPrismaService.element.findMany).toHaveBeenCalledWith({
        where: { jobId: { not: null } },
        include: { job: true },
        orderBy: { scrapedAt: "desc" },
      });
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
