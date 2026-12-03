import { UnitService } from '../../src/api/unit/unit.service.impl';
import { InternalError, NotFoundError } from '../../src/errors/appError';

const mockUnitRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

jest.mock('../../src/api/unit/unit.repository', () => ({
  UnitRepository: jest.fn().mockImplementation(() => mockUnitRepository),
}));

describe('UnitService', () => {
  let unitService: UnitService;

  beforeEach(() => {
    jest.clearAllMocks();
    unitService = new UnitService(mockUnitRepository as any);
  });

  describe('getUnitById', () => {
    it('should throw NotFoundError when the unit does not exist', async () => {
      mockUnitRepository.findById.mockResolvedValue(undefined);

      await expect(unitService.getUnitById(999)).rejects.toThrow(
        'Unit with id 999 not found',
      );
    });
  });

  describe('updateUnit', () => {
    it('should throw NotFoundError when the unit does not exist', async () => {
      mockUnitRepository.update.mockResolvedValue(undefined);

      await expect(unitService.updateUnit(999, { name: 'kg' })).rejects.toThrow(
        'Unit with id 999 not found',
      );
    });

    it('should keep InternalError for unexpected failures', async () => {
      mockUnitRepository.update.mockRejectedValue(new Error('db down'));

      const error = await unitService
        .updateUnit(1, { name: 'kg' })
        .catch((e) => e);

      expect(error).toBeInstanceOf(InternalError);
      expect(error.message).toBe('Failed to update unit');
    });

    it('should propagate business errors without wrapping them', async () => {
      mockUnitRepository.update.mockRejectedValue(
        new NotFoundError('Unit with id 1 not found'),
      );

      const error = await unitService
        .updateUnit(1, { name: 'kg' })
        .catch((e) => e);

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error.message).toBe('Unit with id 1 not found');
    });
  });
});
