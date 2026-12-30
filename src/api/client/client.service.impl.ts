import { ClientRequestDTO } from '../models/DTO/request/clientRequestDTO';
import { ClientResponseDTO } from '../models/DTO/response/clientResponseDTO';
import { ClientSearchResponseDTO } from '../models/DTO/response/clientSearchResponseDTO';
import { ClientMapper } from '../models/mappers/clientMapper';
import { IClientRepository } from './client.repository';
import { IClientService } from './client.service';
import { NotFoundError } from '../../errors/appError';
import { VerifyDuplicate } from '../utils/verifyDuplicate';

export class ClientService implements IClientService {
  constructor(
    private readonly _clientRepository: IClientRepository,
    private readonly _clientMapper: ClientMapper,
  ) {}

  async create(client: ClientRequestDTO): Promise<ClientResponseDTO> {
    await VerifyDuplicate(client.name, this._clientRepository);
    const newClient = this._clientMapper.createClientFromRequestDTO(client);
    return await this._clientRepository.create(newClient);
  }

  async findById(id: number): Promise<ClientResponseDTO | void> {
    const client = await this._clientRepository.findById(id);
    if (!client) {
      throw new NotFoundError(`Client with id ${id} not found`);
    }
    return client;
  }

  async update(
    id: number,
    client: ClientRequestDTO,
  ): Promise<ClientResponseDTO | void> {
    await VerifyDuplicate(client.name, this._clientRepository, id);
    const newClient = this._clientMapper.createClientFromRequestDTO(client);
    const updatedClient = await this._clientRepository.update(id, newClient);
    if (!updatedClient) {
      throw new NotFoundError(`Client with id ${id} not found`);
    }
    return updatedClient;
  }

  async delete(id: number): Promise<ClientResponseDTO | void> {
    const deletedClient = await this._clientRepository.delete(id);
    if (!deletedClient) {
      throw new NotFoundError(`Client with id ${id} not found`);
    }
    return deletedClient;
  }

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ClientSearchResponseDTO> {
    return await this._clientRepository.searchByName(search, page, limit);
  }
}