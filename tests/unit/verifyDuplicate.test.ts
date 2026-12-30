import { IsDuplicated, VerifyDuplicate } from '../../src/api/utils/verifyDuplicate';
import { ValidationError } from '../../src/errors/appError';

describe('verifyDuplicate', () => {
  const repository = {
    findByName: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('IsDuplicated', () => {
    it('should return true when the name already exists', async () => {
      repository.findByName.mockResolvedValue({ id: 7 });

      await expect(IsDuplicated('Sugar', repository)).resolves.toBe(true);
      expect(repository.findByName).toHaveBeenCalledWith('Sugar');
    });

    it('should return false when no entity holds the name', async () => {
      repository.findByName.mockResolvedValue(undefined);

      await expect(IsDuplicated('Sugar', repository)).resolves.toBe(false);
    });

    it('should ignore the row being edited when excludeId matches', async () => {
      repository.findByName.mockResolvedValue({ id: 7 });

      await expect(IsDuplicated('Sugar', repository, 7)).resolves.toBe(false);
    });
  });

  describe('VerifyDuplicate', () => {
    it('should throw a ValidationError when the name is taken', async () => {
      repository.findByName.mockResolvedValue({ id: 7 });

      await expect(VerifyDuplicate('Sugar', repository)).rejects.toThrow(
        ValidationError,
      );
      await expect(VerifyDuplicate('Sugar', repository)).rejects.toThrow(
        'Duplicate entry found for name: Sugar',
      );
    });

    it('should throw when another row holds the name during an update', async () => {
      repository.findByName.mockResolvedValue({ id: 7 });

      await expect(VerifyDuplicate('Sugar', repository, 3)).rejects.toThrow(
        ValidationError,
      );
    });

    it('should not throw when the name is free', async () => {
      repository.findByName.mockResolvedValue(undefined);

      await expect(VerifyDuplicate('Sugar', repository)).resolves.toBeUndefined();
    });

    it('should not throw when the only match is the row being edited', async () => {
      repository.findByName.mockResolvedValue({ id: 7 });

      await expect(VerifyDuplicate('Sugar', repository, 7)).resolves.toBeUndefined();
    });
  });
});
