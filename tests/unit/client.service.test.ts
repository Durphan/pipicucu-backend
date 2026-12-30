import { ClientService } from '../../src/api/client/client.service.impl';
import { ValidationError } from '../../src/errors/appError';
import {
  mockClientRequestDTO,
  mockClientEntity,
  mockClientResponseDTO,
} from '../fixtures/client.fixture';

const mockClientRepository = {
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  searchByName: jest.fn(),
  findByName: jest.fn(),
};

const mockClientMapper = {
  createClientFromRequestDTO: jest.fn(),
  toResponseDTO: jest.fn(),
};

jest.mock('../../src/api/client/client.repository', () => ({
  ClientRepository: jest.fn().mockImplementation(() => mockClientRepository),
}));

jest.mock('../../src/api/models/mappers/clientMapper', () => ({
  ClientMapper: jest.fn().mockImplementation(() => mockClientMapper),
}));

describe('ClientService', () => {
  let clientService: ClientService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockClientRepository.findByName.mockResolvedValue(undefined);
    clientService = new ClientService(
      mockClientRepository as any,
      mockClientMapper as any,
    );
  });

  describe('findById', () => {
    it('should throw NotFoundError when the client does not exist', async () => {
      mockClientRepository.findById.mockResolvedValue(undefined);

      await expect(clientService.findById(999)).rejects.toThrow(
        'Client with id 999 not found',
      );
    });
  });

  describe('create', () => {
    it('should create a client successfully', async () => {
      mockClientMapper.createClientFromRequestDTO.mockReturnValue(
        mockClientEntity,
      );
      mockClientRepository.create.mockResolvedValue(mockClientResponseDTO);

      const result = await clientService.create(mockClientRequestDTO);

      expect(mockClientMapper.createClientFromRequestDTO).toHaveBeenCalledWith(
        mockClientRequestDTO,
      );
      expect(mockClientRepository.create).toHaveBeenCalledWith(
        mockClientEntity,
      );
      expect(result).toEqual(mockClientResponseDTO);
    });

    it('should propagate error on creation failure', async () => {
      const error = new Error('Database error');

      mockClientMapper.createClientFromRequestDTO.mockReturnValue(
        mockClientEntity,
      );
      mockClientRepository.create.mockRejectedValue(error);

      await expect(
        clientService.create(mockClientRequestDTO),
      ).rejects.toThrow(error);
    });

    it('should reject a duplicate name', async () => {
      mockClientRepository.findByName.mockResolvedValue({ id: 9 });

      await expect(clientService.create(mockClientRequestDTO)).rejects.toThrow(
        ValidationError,
      );
      expect(mockClientRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should reject a name already used by another client', async () => {
      mockClientRepository.findByName.mockResolvedValue({ id: 9 });

      await expect(
        clientService.update(1, mockClientRequestDTO),
      ).rejects.toThrow(
        'Duplicate entry found for name: John Doe',
      );
      expect(mockClientRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the client own name on update', async () => {
      mockClientRepository.findByName.mockResolvedValue({ id: 1 });
      mockClientMapper.createClientFromRequestDTO.mockReturnValue(
        mockClientEntity,
      );
      mockClientRepository.update.mockResolvedValue(mockClientResponseDTO);

      const result = await clientService.update(1, mockClientRequestDTO);

      expect(result).toEqual(mockClientResponseDTO);
    });
  });
});
