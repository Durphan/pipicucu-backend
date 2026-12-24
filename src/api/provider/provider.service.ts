import { ProviderRequestDTO } from '../models/DTO/request/providerRequestDTO';
import { ProviderResponseDTO } from '../models/DTO/response/providerResponseDTO';
import { ProviderSearchResponseDTO } from '../models/DTO/response/providerSearchResponseDTO';

export interface IProviderService {
  create(
    requestDTO: ProviderRequestDTO,
  ): Promise<ProviderResponseDTO | void>;
  findById(id: number): Promise<ProviderResponseDTO | void>;
  searchByName(
    search: string,
    page: number,
    limit: number,
    sort: string,
  ): Promise<ProviderSearchResponseDTO | void>;
  update(
    id: number,
    requestDTO: ProviderRequestDTO,
  ): Promise<ProviderResponseDTO | void>;
  delete(id: number): Promise<ProviderResponseDTO | void>;
}