import { ProductRequestDTO } from '../models/DTO/request/productRequestDTO';
import { ProductResponseDTO } from '../models/DTO/response/productResponseDTO';
import { CustomProductResponsePaginatedDTO } from '../models/DTO/response/customProductResponsePaginatedDTO';
import { IProductRepository } from './product.repository';
import { ProductSearchResponseDTO } from '../models/DTO/response/productSearchResponseDTO';
import { ProductMapper } from '../models/mappers/productMapper';
import { IProductService } from './product.service';
import { NotFoundError, rethrow } from '../../errors/appError';
import { VerifyDuplicate } from '../utils/verifyDuplicate';

export class ProductService implements IProductService {
  constructor(
    private readonly _productRepository: IProductRepository,
    private readonly _productMapper: ProductMapper,
  ) {}

  async findById(id: number): Promise<ProductResponseDTO> {
    const product = await this._productRepository.findById(id);
    if (!product) {
      throw new NotFoundError(`findById :: Product id ${id} not found`);
    }
    return product;
  }

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO> {
    return this._productRepository.searchByName(search, page, limit);
  }

  async create(product: ProductRequestDTO): Promise<ProductResponseDTO> {
    try {
      await VerifyDuplicate(product.name, this._productRepository);
      const productEntity =
        await this._productMapper.requestDTOToEntity(product);
      return await this._productRepository.create(productEntity);
    } catch (error: any) {
      rethrow(error, 'Failed to create product');
    }
  }

  async update(
    id: number,
    product: ProductRequestDTO,
  ): Promise<ProductResponseDTO> {
    await VerifyDuplicate(product.name, this._productRepository, id);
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

  async delete(id: number): Promise<ProductResponseDTO> {
    const deletedProduct = await this._productRepository.delete(id);
    if (!deletedProduct) {
      throw new NotFoundError(`delete :: Product id ${id} not found`);
    }
    return deletedProduct;
  }

  async getByCategoryId(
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
