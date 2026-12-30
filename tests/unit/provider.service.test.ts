import { ProviderService } from '../../src/api/provider/provider.service.impl';
import { mockProviderRequestDTO, mockProviderResponseDTO } from '../fixtures/provider.fixture';

const mockProviderRepository = {
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  hasPurchases: jest.fn(),
  delete: jest.fn(),
  searchByName: jest.fn(),
  findByName: jest.fn(),
};

const mockProviderMapper = {
  requestDTOToEntity: jest.fn(),
};

jest.mock('../../src/api/provider/provider.repository', () => ({
  ProviderRepository: jest.fn().mockImplementation(() => mockProviderRepository),
}));

jest.mock('../../src/api/models/mappers/providerMapper', () => ({
  ProviderMapper: jest.fn().mockImplementation(() => mockProviderMapper),
}));

describe('ProviderService', () => {
  let providerService: ProviderService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockProviderRepository.findByName.mockResolvedValue(undefined);
    providerService = new ProviderService(mockProviderRepository as any, mockProviderMapper as any);
  });

  describe('create', () => {
    it('should create a provider successfully', async () => {
      const mockEntity = { id: 1, ...mockProviderRequestDTO };
      mockProviderMapper.requestDTOToEntity.mockReturnValue(mockEntity);
      mockProviderRepository.create.mockResolvedValue(mockProviderResponseDTO);

      const result = await providerService.create(mockProviderRequestDTO);

      expect(mockProviderMapper.requestDTOToEntity).toHaveBeenCalledWith(mockProviderRequestDTO);
      expect(mockProviderRepository.create).toHaveBeenCalledWith(mockEntity);
      expect(result).toEqual(mockProviderResponseDTO);
    });

    it('should propagate error on creation failure', async () => {
      const error = new Error('Database error');
      mockProviderMapper.requestDTOToEntity.mockReturnValue({});
      mockProviderRepository.create.mockRejectedValue(error);

      await expect(providerService.create(mockProviderRequestDTO)).rejects.toThrow(error);
    });

    it('should reject a duplicate name', async () => {
      mockProviderRepository.findByName.mockResolvedValue({ id: 5 });

      await expect(providerService.create(mockProviderRequestDTO)).rejects.toThrow(
        'Duplicate entry found for name: ABC Supplies',
      );
      expect(mockProviderRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return provider by ID', async () => {
      mockProviderRepository.findById.mockResolvedValue(mockProviderResponseDTO);

      const result = await providerService.findById(1);

      expect(mockProviderRepository.findById).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockProviderResponseDTO);
    });

    it('should throw NotFoundError when the provider does not exist', async () => {
      mockProviderRepository.findById.mockResolvedValue(undefined);

      await expect(providerService.findById(999)).rejects.toThrow(
        'Provider with id 999 not found',
      );
    });
  });

  describe('searchByName', () => {
    it('should search providers', async () => {
      const searchResult = { data: [mockProviderResponseDTO], total: 1, page: 1, limit: 10, search: '' };
      mockProviderRepository.searchByName.mockResolvedValue(searchResult);

      const result = await providerService.searchByName('', 1, 10, 'name');

      expect(mockProviderRepository.searchByName).toHaveBeenCalledWith('', 1, 10, 'name');
      expect(result).toEqual(searchResult);
    });
  });

  describe('update', () => {
    it('should update provider successfully', async () => {
      const mockEntity = { id: 1, ...mockProviderRequestDTO };
      mockProviderMapper.requestDTOToEntity.mockReturnValue(mockEntity);
      mockProviderRepository.update.mockResolvedValue(mockProviderResponseDTO);

      const result = await providerService.update(1, mockProviderRequestDTO);

      expect(mockProviderMapper.requestDTOToEntity).toHaveBeenCalledWith(mockProviderRequestDTO);
      expect(mockProviderRepository.update).toHaveBeenCalledWith(1, mockEntity);
      expect(result).toEqual(mockProviderResponseDTO);
    });

    it('should reject a name already used by another provider', async () => {
      mockProviderRepository.findByName.mockResolvedValue({ id: 5 });

      await expect(providerService.update(1, mockProviderRequestDTO)).rejects.toThrow(
        'Duplicate entry found for name: ABC Supplies',
      );
      expect(mockProviderRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the provider own name on update', async () => {
      const mockEntity = { id: 1, ...mockProviderRequestDTO };
      mockProviderRepository.findByName.mockResolvedValue({ id: 1 });
      mockProviderMapper.requestDTOToEntity.mockReturnValue(mockEntity);
      mockProviderRepository.update.mockResolvedValue(mockProviderResponseDTO);

      const result = await providerService.update(1, mockProviderRequestDTO);

      expect(result).toEqual(mockProviderResponseDTO);
    });
  });

  describe('delete', () => {
    it('should delete provider successfully', async () => {
      mockProviderRepository.findById.mockResolvedValue(mockProviderResponseDTO);
      mockProviderRepository.hasPurchases.mockResolvedValue(false);
      mockProviderRepository.delete.mockResolvedValue(mockProviderResponseDTO);

      const result = await providerService.delete(1);

      expect(mockProviderRepository.findById).toHaveBeenCalledWith(1);
      expect(mockProviderRepository.hasPurchases).toHaveBeenCalledWith(1);
      expect(mockProviderRepository.delete).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockProviderResponseDTO);
    });

    it('should reject deletion when the provider has purchases', async () => {
      mockProviderRepository.findById.mockResolvedValue(mockProviderResponseDTO);
      mockProviderRepository.hasPurchases.mockResolvedValue(true);

      await expect(providerService.delete(1)).rejects.toThrow(
        'Cannot delete provider with existing purchases',
      );
      expect(mockProviderRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundError and skip the delete when missing', async () => {
      mockProviderRepository.findById.mockResolvedValue(undefined);

      await expect(providerService.delete(999)).rejects.toThrow(
        'Provider with id 999 not found',
      );
      expect(mockProviderRepository.delete).not.toHaveBeenCalled();
    });
  });
});