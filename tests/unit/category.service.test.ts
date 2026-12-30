import { CategoryService } from '../../src/api/category/category.service.impl';
import { NotFoundError, ValidationError } from '../../src/errors/appError';

const mockCategoryRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  findByName: jest.fn(),
};

describe('CategoryService', () => {
  let categoryService: CategoryService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCategoryRepository.findByName.mockResolvedValue(undefined);
    categoryService = new CategoryService(mockCategoryRepository as any);
  });

  describe('create', () => {
    it('should reject a duplicate name', async () => {
      mockCategoryRepository.findByName.mockResolvedValue({ id: 2 });

      await expect(categoryService.create({ name: 'Pizzas' })).rejects.toThrow(
        ValidationError,
      );
      expect(mockCategoryRepository.create).not.toHaveBeenCalled();
    });

    it('should create a category when the name is free', async () => {
      mockCategoryRepository.findByName.mockResolvedValue(undefined);
      mockCategoryRepository.create.mockResolvedValue({ id: 1, name: 'Pizzas' });

      const result = await categoryService.create({ name: 'Pizzas' });

      expect(result).toEqual({ id: 1, name: 'Pizzas' });
    });
  });

  describe('update', () => {
    it('should reject a name already used by another category', async () => {
      mockCategoryRepository.findByName.mockResolvedValue({ id: 2 });

      await expect(categoryService.update(1, { name: 'Pizzas' })).rejects.toThrow(
        'Duplicate entry found for name: Pizzas',
      );
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the category own name on update', async () => {
      mockCategoryRepository.findByName.mockResolvedValue({ id: 1 });
      mockCategoryRepository.update.mockResolvedValue({ id: 1, name: 'Pizzas' });

      const result = await categoryService.update(1, { name: 'Pizzas' });

      expect(result).toEqual({ id: 1, name: 'Pizzas' });
    });

    it('should throw NotFoundError when the category does not exist', async () => {
      mockCategoryRepository.findByName.mockResolvedValue(undefined);
      mockCategoryRepository.update.mockResolvedValue(undefined);

      await expect(categoryService.update(999, { name: 'Pizzas' })).rejects.toThrow(
        NotFoundError,
      );
    });
  });
});
