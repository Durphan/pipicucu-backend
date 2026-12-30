import { UnitService } from '../../src/api/unit/unit.service.impl';
import { InternalError, NotFoundError } from '../../src/errors/appError';

const mockUnitRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  findByName: jest.fn(),
};

jest.mock('../../src/api/unit/unit.repository', () => ({
  UnitRepository: jest.fn().mockImplementation(() => mockUnitRepository),
}));

describe('UnitService', () => {
  let unitService: UnitService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUnitRepository.findByName.mockResolvedValue(undefined);
    unitService = new UnitService(mockUnitRepository as any);
  });

  describe('create', () => {
    it('should reject a duplicate name', async () => {
      mockUnitRepository.findByName.mockResolvedValue({ id: 3 });

      await expect(
        unitService.create({ name: 'kg', factor: 1 }),
      ).rejects.toThrow('Duplicate entry found for name: kg');
      expect(mockUnitRepository.create).not.toHaveBeenCalled();
    });

    it('should create a unit when the name is free', async () => {
      mockUnitRepository.findByName.mockResolvedValue(undefined);
      mockUnitRepository.create.mockResolvedValue({ id: 3, name: 'kg' });

      const result = await unitService.create({ name: 'kg', factor: 1 });

      expect(result).toEqual({ id: 3, name: 'kg' });
    });
  });

  describe('findById', () => {
    it('should throw NotFoundError when the unit does not exist', async () => {
      mockUnitRepository.findById.mockResolvedValue(undefined);

      await expect(unitService.findById(999)).rejects.toThrow(
        'Unit with id 999 not found',
      );
    });
  });

  describe('update', () => {
    it('should reject a name already used by another unit', async () => {
      mockUnitRepository.findByName.mockResolvedValue({ id: 3 });

      await expect(unitService.update(1, { name: 'kg' })).rejects.toThrow(
        'Duplicate entry found for name: kg',
      );
      expect(mockUnitRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the unit own name on update', async () => {
      mockUnitRepository.findByName.mockResolvedValue({ id: 1 });
      mockUnitRepository.update.mockResolvedValue({ id: 1, name: 'kg' });

      const result = await unitService.update(1, { name: 'kg' });

      expect(result).toEqual({ id: 1, name: 'kg' });
    });

    it('should skip the duplicate check when name is not sent', async () => {
      mockUnitRepository.update.mockResolvedValue({ id: 1, factor: 2 });

      const result = await unitService.update(1, { factor: 2 });

      expect(mockUnitRepository.findByName).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 1, factor: 2 });
    });

    it('should throw NotFoundError when the unit does not exist', async () => {
      mockUnitRepository.update.mockResolvedValue(undefined);

      await expect(unitService.update(999, { name: 'kg' })).rejects.toThrow(
        'Unit with id 999 not found',
      );
    });

    it('should keep InternalError for unexpected failures', async () => {
      mockUnitRepository.update.mockRejectedValue(new Error('db down'));

      const error = await unitService
        .update(1, { name: 'kg' })
        .catch((e) => e);

      expect(error).toBeInstanceOf(InternalError);
      expect(error.message).toBe('Failed to update unit');
    });

    it('should propagate business errors without wrapping them', async () => {
      mockUnitRepository.update.mockRejectedValue(
        new NotFoundError('Unit with id 1 not found'),
      );

      const error = await unitService
        .update(1, { name: 'kg' })
        .catch((e) => e);

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error.message).toBe('Unit with id 1 not found');
    });
  });
});
