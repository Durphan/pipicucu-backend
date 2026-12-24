import { ClientService } from '../../src/api/client/client.service.impl';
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
  });
});
