import { Repository } from 'typeorm';
import { IBaseRepository, ISearchByNameRepository } from '../common/repository';
import { Product } from '../models/entity';
import { ProductMapper } from '../models/mappers/productMapper';
import { ProductSearchResponseDTO } from '../models/DTO/response/productSearchResponseDTO';
import { ProductResponseDTO } from '../models/DTO/response/productResponseDTO';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedScope,
  sessionScope,
  sessionWhere,
  verifyOwnership,
} from '../../config/session';
import { CustomProductResponsePaginatedDTO } from '../models/DTO/response/customProductResponsePaginatedDTO';

export interface IProductRepository
  extends IBaseRepository<Product, ProductResponseDTO>,
    ISearchByNameRepository<ProductSearchResponseDTO, Product> {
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

export class ProductRepository implements IProductRepository {
  constructor(
    private readonly _dbProductRepository: Repository<Product>,
    private readonly _productMapper: ProductMapper,
  ) {}

  private getCteQuery(): string {
    return `
      WITH prepareable_table AS (
        SELECT ri."recipeId", ri."ingredientId", ri.quantity,
               CASE WHEN i.stock > 0 THEN trunc((i.stock / ri.quantity),0) ELSE 0 END AS "prepareable"
        FROM "RecipeIngredient" ri
        INNER JOIN "Ingredient" i ON i.id = ri."ingredientId"
      ),
      prepareable_recipes_table AS (
        SELECT r.id, MIN(pt.prepareable) AS "maxPrepareable", SUM(COALESCE(i.cost, 0) * pt.quantity) AS "cost"
        FROM "Recipe" r
        INNER JOIN prepareable_table pt ON pt."recipeId" = r.id
        INNER JOIN "Ingredient" i ON i.id = pt."ingredientId"
        GROUP BY r.id
      )
    `;
  }

  private getCostQuery(recipeId: number): string {
    return `${this.getCteQuery()}
      SELECT prt."cost" FROM prepareable_recipes_table prt WHERE prt.id = ${recipeId}
    `;
  }

  private getProductsQuery(filter: string): {
    dataQuery: string;
    countQuery: string;
  } {
    const cte = this.getCteQuery();
    const dataQuery = `${cte}
      SELECT p.id, p.name, p."preTaxPrice", p.price, p."createdAt", p."updatedAt", p."recipeId", p."categoryId",
             c.name AS "categoryName", prt."maxPrepareable", prt."cost"
      FROM "Product" p
      INNER JOIN prepareable_recipes_table prt ON prt.id = p."recipeId"
      INNER JOIN "Category" c ON p."categoryId" = c.id
      WHERE (${filter})
      AND (p."sessionId" = $4 OR p."sessionId" IS NULL)
      AND p."productTypeId" = 1
      ORDER BY p.id
      LIMIT $2 OFFSET $3
    `;
    const countQuery = `${cte}
      SELECT COUNT(*) AS total
      FROM "Product" p
      INNER JOIN prepareable_recipes_table prt ON prt.id = p."recipeId"
      WHERE (${filter})
      AND (p."sessionId" = $2 OR p."sessionId" IS NULL)
    `;
    return { dataQuery, countQuery };
  }

  async findById(id: number): Promise<ProductResponseDTO | void> {
    try {
      const product = await this._dbProductRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.category', 'category')
        .leftJoinAndSelect('product.recipe', 'recipe')
        .leftJoinAndSelect('recipe.recipeIngredient', 'recipeIngredient')
        .leftJoinAndSelect('recipeIngredient.ingredient', 'ingredient')
        .where('product.id = :id', { id })
        .andWhere(sessionOwnedScope('product'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!product) {
        console.warn(`No product found with id ${id}`);
        return;
      }
      // Get cost using CTE
      if (product.recipeId) {
        const costQuery = this.getCostQuery(product.recipeId);
        const costResult = await this._dbProductRepository.query(costQuery);
        if (costResult.length > 0) {
          product.recipe.cost = parseFloat(costResult[0].cost);
        }
      }
      return this._productMapper.toResponseDTO(product);
    } catch (error: any) {
      console.error(`Error finding product with id ${id}:`, error);
      throw new InternalError('Failed to find product by ID');
    }
  }

  async create(product: Product): Promise<ProductResponseDTO> {
    try {
      const productCreated = await this._dbProductRepository.save(product);
      return this._productMapper.toResponseDTO(productCreated);
    } catch (error: any) {
      console.error('Error creating product:', error);
      throw new InternalError('Failed to create product');
    }
  }
  async update(
    id: number,
    product: Product,
  ): Promise<ProductResponseDTO | void> {
    product.id = id;
    try {
      const existingProduct = await this._dbProductRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.category', 'category')
        .leftJoinAndSelect('product.recipe', 'recipe')
        .leftJoinAndSelect('recipe.recipeIngredient', 'recipeIngredient')
        .leftJoinAndSelect('recipeIngredient.ingredient', 'ingredient')
        .where('product.id = :id', { id })
        .andWhere(sessionOwnedScope('product'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!existingProduct) {
        console.warn(`No product found with id ${id} to update`);
        return;
      }
      product.sessionId = getSessionId();
      product.recipe.id = existingProduct.recipe.id;
      existingProduct.recipe.recipeIngredient.forEach(verifyOwnership);
      await this._dbProductRepository.manager.remove(
        existingProduct.recipe.recipeIngredient,
      );
      const updatedProduct = await this._dbProductRepository.save(product);
      return this._productMapper.toResponseDTO(updatedProduct);
    } catch (error: any) {
      console.error(`Error updating product with id ${id}:`, error);
      throw new InternalError('Failed to update product');
    }
  }

  async delete(id: number): Promise<ProductResponseDTO | void> {
    try {
      const productToDelete = await this._dbProductRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.category', 'category')
        .leftJoinAndSelect('product.recipe', 'recipe')
        .leftJoinAndSelect('recipe.recipeIngredient', 'recipeIngredient')
        .leftJoinAndSelect('recipeIngredient.ingredient', 'ingredient')
        .where('product.id = :id', { id })
        .andWhere(sessionOwnedScope('product'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!productToDelete) {
        console.warn(`No product found with id ${id} to delete`);
        return;
      }
      productToDelete.recipe.recipeIngredient.forEach(verifyOwnership);
      await this._dbProductRepository.manager.remove(productToDelete.recipe);
      const result = await this._dbProductRepository.delete({
        id,
        sessionId: getSessionId(),
      });
      if (result.affected === 0) {
        return;
      }
      return this._productMapper.toResponseDTO(productToDelete);
    } catch (error: any) {
      console.error(`Error deleting product with id ${id}:`, error);
      throw new InternalError('Failed to delete product');
    }
  }

  async getByCategoryId(
    categoryId: number,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO> {
    try {
      const offset = (page - 1) * limit;
      const { dataQuery, countQuery } =
        this.getProductsQuery(`p."categoryId" = $1`);
      const [dataResult, countResult] = await Promise.all([
        this._dbProductRepository.query(dataQuery, [
          categoryId,
          limit,
          offset,
          getSessionId(),
        ]),
        this._dbProductRepository.query(countQuery, [
          categoryId,
          getSessionId(),
        ]),
      ]);
      const total = parseInt(countResult[0].total);
      // Map to Product-like objects
      const products = dataResult.map((row: any) => ({
        id: row.id,
        name: row.name,
        preTaxPrice: parseFloat(row.preTaxPrice),
        price: parseFloat(row.price),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        recipeId: row.recipeId,
        categoryId: row.categoryId,
        category: { name: row.categoryName },
        maxPrepareable: parseFloat(row.maxPrepareable),
        cost: parseFloat(row.cost),
      }));
      const findAndCount: [any[], number] = [products, total];
      return this._productMapper.searchToResponseDTO(
        findAndCount,
        products[0]?.category.name || '',
        page,
        limit,
      );
    } catch (error: any) {
      console.error(
        `Error finding products by category id ${categoryId}:`,
        error,
      );
      throw new InternalError('Failed to find products by category id');
    }
  }

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<ProductSearchResponseDTO> {
    try {
      const offset = (page - 1) * limit;
      const { dataQuery, countQuery } =
        this.getProductsQuery(`p.name ILIKE $1`);
      const [dataResult, countResult] = await Promise.all([
        this._dbProductRepository.query(dataQuery, [
          `%${search}%`,
          limit,
          offset,
          getSessionId(),
        ]),
        this._dbProductRepository.query(countQuery, [
          `%${search}%`,
          getSessionId(),
        ]),
      ]);
      const total = parseInt(countResult[0].total);
      const products = dataResult.map((row: any) => ({
        id: row.id,
        name: row.name,
        preTaxPrice: parseFloat(row.preTaxPrice),
        price: parseFloat(row.price),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        recipeId: row.recipeId,
        categoryId: row.categoryId,
        category: { name: row.categoryName },
        maxPrepareable: parseFloat(row.maxPrepareable),
        cost: parseFloat(row.cost),
      }));
      const findAndCount: [any[], number] = [products, total];
      return this._productMapper.searchToResponseDTO(
        findAndCount,
        search,
        page,
        limit,
      );
    } catch (error: any) {
      console.error(`Error finding products by name ${search}:`, error);
      throw new InternalError('Failed to find products by name');
    }
  }

  async findByName(name: string): Promise<Product | void> {
    try {
      const product = await this._dbProductRepository.findOne({
        where: sessionWhere<Product>({ name }),
      });
      return product ?? undefined;
    } catch (error: any) {
      console.error(`Error finding product by name ${name}:`, error);
      throw new InternalError('Failed to find product by name');
    }
  }

  async getAllCustomProducts(
    page: number,
    limit: number,
  ): Promise<
    CustomProductResponsePaginatedDTO
  > {
    try {
      const offset = (page - 1) * limit;
      const [products, total] = await this._dbProductRepository
        .createQueryBuilder('product')
        .leftJoinAndSelect('product.productType', 'productType')
        .leftJoinAndSelect('product.parentProduct', 'parentProduct')
        .leftJoinAndSelect('parentProduct.category', 'category')
        .leftJoinAndSelect('product.recipe', 'recipe')
        .leftJoinAndSelect('recipe.recipeIngredient', 'recipeIngredient')
        .leftJoinAndSelect('recipeIngredient.ingredient', 'ingredient')
        .where('product.productTypeId = :customTypeId', { customTypeId: 2 })
        .andWhere(sessionScope('product'), { sessionId: getSessionId() })
        .orderBy('product.id', 'ASC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();

      return new CustomProductResponsePaginatedDTO(
        [products, total],
        page,
        limit,
      );
    } catch (error: any) {
      console.error('Error finding all custom products:', error);
      throw new InternalError('Failed to find all custom products');
    }
  }
}
