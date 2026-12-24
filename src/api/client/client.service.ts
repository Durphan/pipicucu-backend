import { ClientRequestDTO } from '../models/DTO/request/clientRequestDTO';
import { ClientResponseDTO } from '../models/DTO/response/clientResponseDTO';
import { ClientSearchResponseDTO } from '../models/DTO/response/clientSearchResponseDTO';

export interface IClientService {
  create(client: ClientRequestDTO): Promise<ClientResponseDTO>;

  findById(id: number): Promise<ClientResponseDTO | void>;

  update(
    id: number,
    client: ClientRequestDTO,
  ): Promise<ClientResponseDTO | void>;

  delete(id: number): Promise<ClientResponseDTO | void>;

  searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ClientSearchResponseDTO>;
}
