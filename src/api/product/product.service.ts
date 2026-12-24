import { ProductRequestDTO } from '../models/DTO/request/productRequestDTO';
import { CustomProductResponsePaginatedDTO } from '../models/DTO/response/customProductResponsePaginatedDTO';
import { ProductResponseDTO } from '../models/DTO/response/productResponseDTO';
import { ProductSearchResponseDTO } from '../models/DTO/response/productSearchResponseDTO';

export interface IProductService {
  searchByName(
    name: string,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO>;
  findById(
    id: number,
  ): Promise<ProductResponseDTO>;
  create(product: ProductRequestDTO): Promise<ProductResponseDTO>;
  update(id: number, product: ProductRequestDTO): Promise<ProductResponseDTO>;
  delete(id: number): Promise<ProductResponseDTO>;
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
