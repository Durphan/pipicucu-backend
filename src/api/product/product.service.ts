import { IBaseService } from '../common/service';
import { ProductRequestDTO } from '../models/DTO/request/productRequestDTO';
import { CustomProductResponsePaginatedDTO } from '../models/DTO/response/customProductResponsePaginatedDTO';
import { ProductResponseDTO } from '../models/DTO/response/productResponseDTO';
import { ProductSearchResponseDTO } from '../models/DTO/response/productSearchResponseDTO';

export interface IProductService
  extends IBaseService<
    ProductRequestDTO,
    ProductRequestDTO,
    ProductResponseDTO
  > {
  delete(id: number): Promise<ProductResponseDTO>;
  searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO>;
  getByCategoryId(
    categoryId: number,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO>;
  getAllCustomProducts(
    page: number,
    limit: number,
  ): Promise<CustomProductResponsePaginatedDTO>;
}
