import { IngredientService } from '../../src/api/ingredient/ingredient.service.impl';
import { NotFoundError, ValidationError } from '../../src/errors/appError';

const mockIngredientRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  searchByName: jest.fn(),
  findByName: jest.fn(),
  getAllUnits: jest.fn(),
};

const mockIngredientMapper = {
  requestDTOToEntity: jest.fn(),
};

describe('IngredientService', () => {
  let ingredientService: IngredientService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIngredientRepository.findByName.mockResolvedValue(undefined);
    ingredientService = new IngredientService(
      mockIngredientRepository as any,
      mockIngredientMapper as any,
    );
  });

  describe('create', () => {
    it('should reject a duplicate name', async () => {
      mockIngredientRepository.findByName.mockResolvedValue({ id: 4 });

      await expect(
        ingredientService.create({ name: 'Sugar', unitId: 1, lossFactor: 0.1, cost: 1, stock: 10 }),
      ).rejects.toThrow(ValidationError);
      expect(mockIngredientRepository.create).not.toHaveBeenCalled();
    });

    it('should create an ingredient when the name is free', async () => {
      const entity = { id: 4, name: 'Sugar' };
      mockIngredientRepository.findByName.mockResolvedValue(undefined);
      mockIngredientMapper.requestDTOToEntity.mockReturnValue(entity);
      mockIngredientRepository.create.mockResolvedValue(entity);

      const result = await ingredientService.create({
        name: 'Sugar',
        unitId: 1,
        lossFactor: 0.1,
        cost: 1,
        stock: 10,
      });

      expect(result).toEqual(entity);
    });
  });

  describe('update', () => {
    it('should reject a name already used by another ingredient', async () => {
      mockIngredientRepository.findByName.mockResolvedValue({ id: 4 });

      await expect(
        ingredientService.update(1, {
          name: 'Sugar',
          unitId: 1,
          lossFactor: 0.1,
          cost: 1,
          stock: 10,
        }),
      ).rejects.toThrow('Duplicate entry found for name: Sugar');
      expect(mockIngredientRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the ingredient own name on update', async () => {
      const entity = { id: 1, name: 'Sugar' };
      mockIngredientRepository.findByName.mockResolvedValue({ id: 1 });
      mockIngredientMapper.requestDTOToEntity.mockReturnValue(entity);
      mockIngredientRepository.update.mockResolvedValue(entity);

      const result = await ingredientService.update(1, {
        name: 'Sugar',
        unitId: 1,
        lossFactor: 0.1,
        cost: 1,
        stock: 10,
      });

      expect(result).toEqual(entity);
    });

    it('should throw NotFoundError when the ingredient does not exist', async () => {
      mockIngredientRepository.findByName.mockResolvedValue(undefined);
      mockIngredientMapper.requestDTOToEntity.mockReturnValue({});
      mockIngredientRepository.update.mockResolvedValue(undefined);

      await expect(
        ingredientService.update(999, {
          name: 'Sugar',
          unitId: 1,
          lossFactor: 0.1,
          cost: 1,
          stock: 10,
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
