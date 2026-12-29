import { Repository } from 'typeorm';
import { IBaseRepository, ISearchByNameRepository } from '../common/repository';
import { Client } from '../models/entity';
import { ClientResponseDTO } from '../models/DTO/response/clientResponseDTO';
import { ClientSearchResponseDTO } from '../models/DTO/response/clientSearchResponseDTO';
import { ClientMapper } from '../models/mappers/clientMapper';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedWhere,
  sessionScope,
  sessionWhere,
} from '../../config/session';
import logger from '../../config/logger';

export interface IClientRepository
  extends IBaseRepository<Client, ClientResponseDTO>,
    ISearchByNameRepository<ClientSearchResponseDTO, Client> {}

export class ClientRepository implements IClientRepository {
  constructor(
    private readonly _dbClientRepository: Repository<Client>,
    private readonly _clientMapper: ClientMapper,
  ) {}

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ClientSearchResponseDTO> {
    try {
      const clients = await this._dbClientRepository
        .createQueryBuilder('client')
        .leftJoinAndSelect('client.orders', 'order')
        .where('client.name ILIKE :search', { search: `%${search}%` })
        .andWhere(sessionScope('client'), { sessionId: getSessionId() })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return this._clientMapper.createSearchToClientSearchDTO(
        clients,
        search,
        page,
        limit,
      );
    } catch (error: any) {
      logger.error('Error searching clients by name', {
        search,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to search clients by name');
    }
  }

  async findByName(name: string): Promise<Client | void> {
    try {
      const client = await this._dbClientRepository.findOne({
        where: sessionWhere<Client>({ name }),
      });
      return client ?? undefined;
    } catch (error: any) {
      logger.error('Error finding client by name', {
        name,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to find client by name');
    }
  }

  async findById(id: number): Promise<ClientResponseDTO | void> {
    try {
      return await this._dbClientRepository
        .createQueryBuilder('client')
        .leftJoinAndSelect('client.orders', 'order')
        .where('client.id = :id', { id })
        .andWhere(sessionScope('client'), { sessionId: getSessionId() })
        .getOne()
        .then((client) => {
          if (client) {
            return this._clientMapper.toResponseDTO(client);
          }
          return undefined;
        });
    } catch (error: any) {
      logger.error('Error fetching client by ID', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to fetch client');
    }
  }

  async create(client: Client): Promise<ClientResponseDTO> {
    try {
      return await this._dbClientRepository.save(client).then((savedClient) => {
        logger.info('Client created successfully', {
          clientId: savedClient.id,
          sessionId: savedClient.sessionId,
        });
        return this._clientMapper.toResponseDTO(savedClient);
      });
    } catch (error: any) {
      logger.error('Error creating client', {
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to create client');
    }
  }

  async update(id: number, client: Client): Promise<ClientResponseDTO | void> {
    try {
      const where = sessionOwnedWhere<Client>({ id });
      const owned = await this._dbClientRepository.findOne({
        where,
      });
      if (!owned) {
        return;
      }
      const existingClient = await this._dbClientRepository.update(where, {
        ...client,
        sessionId: getSessionId(),
      });
      if (existingClient.affected === 0) {
        return;
      }
      return this._clientMapper.toResponseDTO({ ...client, id });
    } catch (error: any) {
      logger.error('Error updating client', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError(`Failed to update client`);
    }
  }

  async delete(id: number): Promise<ClientResponseDTO | void> {
    try {
      const where = sessionOwnedWhere<Client>({ id });
      const client = await this._dbClientRepository.findOne({
        where,
      });
      if (client) {
        const result = await this._dbClientRepository.delete(where);
        if (result.affected === 0) {
          return;
        }
        return this._clientMapper.toResponseDTO(client);
      }
      return;
    } catch (error: any) {
      logger.error('Error deleting client', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError(`Failed to delete client`);
    }
  }
}
