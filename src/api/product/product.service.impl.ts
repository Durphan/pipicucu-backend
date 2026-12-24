import { ProductRequestDTO } from '../models/DTO/request/productRequestDTO';
import { ProductResponseDTO } from '../models/DTO/response/productResponseDTO';
import { CustomProductResponsePaginatedDTO } from '../models/DTO/response/customProductResponsePaginatedDTO';
import { IProductRepository } from './product.repository';
import { ProductSearchResponseDTO } from '../models/DTO/response/productSearchResponseDTO';
import { ProductMapper } from '../models/mappers/productMapper';
import { IProductService } from './product.service';
import { NotFoundError, rethrow } from '../../errors/appError';

export class ProductService implements IProductService {
  constructor(
    private readonly _productRepository: IProductRepository,
    private readonly _productMapper: ProductMapper,
  ) {}

  async getProductById(id: number): Promise<ProductResponseDTO> {
    const product = await this._productRepository.findById(id);
    if (!product) {
      throw new NotFoundError(`findById :: Product id ${id} not found`);
    }
    return product;
  }

  async getByName(
    name: string,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO> {
    return this._productRepository.searchByName(name, page, limit);
  }

  async createProduct(product: ProductRequestDTO): Promise<ProductResponseDTO> {
    try {
      const productEntity =
        await this._productMapper.requestDTOToEntity(product);
      return await this._productRepository.create(productEntity);
    } catch (error: any) {
      rethrow(error, 'Failed to create product');
    }
  }

  async updateProduct(
    id: number,
    product: ProductRequestDTO,
  ): Promise<ProductResponseDTO> {
    const productEntity = await this._productMapper.requestDTOToEntity(product);
    const updatedProduct = await this._productRepository.update(
      id,
      productEntity,
    );
    if (!updatedProduct) {
      throw new NotFoundError(`update :: Product id ${id} not found`);
    }
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<ProductResponseDTO> {
    const deletedProduct = await this._productRepository.delete(id);
    if (!deletedProduct) {
      throw new NotFoundError(`delete :: Product id ${id} not found`);
    }
    return deletedProduct;
  }

  async getProductsByCategoryId(
    categoryId: number,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO> {
    return await this._productRepository.getByCategoryId(
      categoryId,
      page,
      limit,
    );
  }

  async getAllCustomProducts(
    page: number,
    limit: number,
  ): Promise<CustomProductResponsePaginatedDTO> {
    return this._productRepository.getAllCustomProducts(page, limit);
  }
}
