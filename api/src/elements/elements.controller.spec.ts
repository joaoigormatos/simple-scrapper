import { Test, TestingModule } from '@nestjs/testing';
import { ElementsController } from './elements.controller';
import { ElementsService } from './elements.service';
import { CreateElementDto } from './dto/create-element.dto';
import { UpdateElementDto } from './dto/update-element.dto';
import { FilterElementDto } from './dto/filter-element.dto';

describe('ElementsController', () => {
  let controller: ElementsController;
  let service: ElementsService;

  const mockElementsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAllGroupedByJob: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ElementsController],
      providers: [
        {
          provide: ElementsService,
          useValue: mockElementsService,
        },
      ],
    }).compile();

    controller = module.get<ElementsController>(ElementsController);
    service = module.get<ElementsService>(ElementsService);

    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an element', async () => {
      const createDto: CreateElementDto = {
        title: 'Test Element',
        url: 'https://example.com',
      };
      const expectedResult = { id: '1', ...createDto };

      mockElementsService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createDto);

      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should return list of elements', async () => {
      const filterDto: FilterElementDto = { page: 1, limit: 20 };
      const expectedResult = {
        data: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      };

      mockElementsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(filterDto);

      expect(service.findAll).toHaveBeenCalledWith(filterDto);
      expect(result).toEqual(expectedResult);
    });

    it('should return elements grouped by job when groupBy=job', async () => {
      const filterDto: FilterElementDto = { groupBy: 'job' };
      const expectedResult = [
        {
          jobId: 'job-1',
          status: 'COMPLETED',
          elements: [],
        },
      ];

      mockElementsService.findAllGroupedByJob.mockResolvedValue(expectedResult);

      const result = await controller.findAll(filterDto);

      expect(service.findAllGroupedByJob).toHaveBeenCalled();
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return an element by id', async () => {
      const expectedResult = {
        id: '1',
        title: 'Test Element',
        url: 'https://example.com',
      };

      mockElementsService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne('1');

      expect(service.findOne).toHaveBeenCalledWith('1');
      expect(result).toEqual(expectedResult);
    });
  });

  describe('update', () => {
    it('should update an element', async () => {
      const updateDto: UpdateElementDto = { title: 'Updated Title' };
      const expectedResult = { id: '1', title: 'Updated Title' };

      mockElementsService.update.mockResolvedValue(expectedResult);

      const result = await controller.update('1', updateDto);

      expect(service.update).toHaveBeenCalledWith('1', updateDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('remove', () => {
    it('should delete an element', async () => {
      const expectedResult = { message: 'Element deleted successfully' };

      mockElementsService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove('1');

      expect(service.remove).toHaveBeenCalledWith('1');
      expect(result).toEqual(expectedResult);
    });
  });
});
