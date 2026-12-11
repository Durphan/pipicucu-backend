import { ClientRequestDTO } from '../DTO/request/clientRequestDTO';
import { ClientResponseDTO } from '../DTO/response/clientResponseDTO';
import { ClientSearchResponseDTO } from '../DTO/response/clientSearchResponseDTO';
import { Client } from '../entity';

export interface IClientEntityMapper {
  createClientFromRequestDTO(requestDTO: ClientRequestDTO): Client;
}

export interface IClientResponseMapper {
  toResponseDTO(client: Client): ClientResponseDTO;
}

export interface IClientSearchMapper {
  createSearchToClientSearchDTO(
    resultsAndCount: [Client[], number],
    search: string,
    page: number,
    limit: number,
  ): ClientSearchResponseDTO;
}

export class ClientMapper implements IClientEntityMapper, IClientResponseMapper, IClientSearchMapper {
  public createClientFromRequestDTO(requestDTO: ClientRequestDTO): Client {
    const client = new Client();
    client.name = requestDTO.name;
    client.phoneNumber = requestDTO.phoneNumber;
    client.address = requestDTO.address;
    client.facebookUsername = requestDTO.facebookUsername ? requestDTO.facebookUsername : null;
    client.instagramUsername = requestDTO.instagramUsername ? requestDTO.instagramUsername : null;
    return client;
  }

  public createSearchToClientSearchDTO(
    resultsAndCount: [Client[], number],
    search: string,
    page: number,
    limit: number,
  ): ClientSearchResponseDTO {
    const result = new ClientSearchResponseDTO(
      search,
      resultsAndCount[1],
      page,
      limit,
      resultsAndCount[0].map((client) => ({
        id: client.id.toString(),
        name: client.name,
        phoneNumber: client.phoneNumber,
        address: client.address,
        instagramUsername: client.instagramUsername ? client.instagramUsername : null,
        facebookUsername: client.facebookUsername ? client.facebookUsername : null,
        lastOrder:
          client.orders[client.orders.length - 1]?.createdAt.toISOString() ??
          null,
      })),
    );
    return result;
  }

  public toResponseDTO(client: Client): ClientResponseDTO {
    return new ClientResponseDTO(client);
  }
}
