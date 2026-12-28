import { IBaseService } from '../common/service';
import { ClientRequestDTO } from '../models/DTO/request/clientRequestDTO';
import { ClientResponseDTO } from '../models/DTO/response/clientResponseDTO';
import { ClientSearchResponseDTO } from '../models/DTO/response/clientSearchResponseDTO';

export interface IClientService
  extends IBaseService<
    ClientRequestDTO,
    ClientRequestDTO,
    ClientResponseDTO | void
  > {
  create(client: ClientRequestDTO): Promise<ClientResponseDTO>;

  searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ClientSearchResponseDTO>;
}
