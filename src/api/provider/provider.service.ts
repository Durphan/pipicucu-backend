import { IBaseService } from '../common/service';
import { ProviderRequestDTO } from '../models/DTO/request/providerRequestDTO';
import { ProviderResponseDTO } from '../models/DTO/response/providerResponseDTO';
import { ProviderSearchResponseDTO } from '../models/DTO/response/providerSearchResponseDTO';

export interface IProviderService
  extends IBaseService<
    ProviderRequestDTO,
    ProviderRequestDTO,
    ProviderResponseDTO | void
  > {
  searchByName(
    search: string,
    page: number,
    limit: number,
    sort: string,
  ): Promise<ProviderSearchResponseDTO | void>;
}