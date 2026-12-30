import { Repository } from 'typeorm';
import { IBaseRepository } from '../common/repository';
import { Category } from '../models/entity';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedWhere,
  sessionWhere,
} from '../../config/session';

export interface ICategoryRepository
  extends IBaseRepository<Category, Category> {
  findAll(): Promise<Category[]>;
  update(id: number, category: Partial<Category>): Promise<Category | void>;
  findByName(name: string): Promise<Category | void>;
}

export class CategoryRepository implements ICategoryRepository {
  constructor(private readonly dbCategoryRepository: Repository<Category>) {}

  async findById(id: number): Promise<Category | void> {
    try {
      const category = await this.dbCategoryRepository.findOne({
        where: sessionWhere<Category>({ id }),
      });
      if (!category) {
        return;
      }
      return category;
    } catch (error: any) {
      console.error(`Error finding category with id ${id}:`, error);
      throw new InternalError('Failed to find category by ID');
    }
  }

  async findAll(): Promise<Category[]> {
    try {
      return await this.dbCategoryRepository.find({
        where: sessionWhere<Category>({}),
      });
    } catch (error: any) {
      console.error('Error finding all categories:', error);
      throw new InternalError('Failed to find categories');
    }
  }

  async findByName(name: string): Promise<Category | void> {
    try {
      const category = await this.dbCategoryRepository.findOne({
        where: sessionWhere<Category>({ name }),
      });
      return category ?? undefined;
    } catch (error: any) {
      console.error(`Error finding category with name ${name}:`, error);
      throw new InternalError('Failed to find category by name');
    }
  }

  async create(category: Category): Promise<Category> {
    try {
      const newCategory = this.dbCategoryRepository.create(category);
      return await this.dbCategoryRepository.save(newCategory);
    } catch (error: any) {
      console.error('Error creating category:', error);
      throw new InternalError('Failed to create category');
    }
  }

  async update(
    id: number,
    category: Partial<Category>,
  ): Promise<Category | void> {
    try {
      const where = sessionOwnedWhere<Category>({ id });
      const result = await this.dbCategoryRepository.update(where, {
        ...category,
        sessionId: getSessionId(),
      });
      if (result.affected === 0) {
        return;
      }
      return (await this.dbCategoryRepository.findOne({ where })) ?? undefined;
    } catch (error: any) {
      console.error(`Error updating category with id ${id}:`, error);
      throw new InternalError('Failed to update category');
    }
  }

  async delete(id: number): Promise<Category | void> {
    try {
      const where = sessionOwnedWhere<Category>({ id });
      const category = await this.dbCategoryRepository.findOne({ where });
      if (!category) {
        return;
      }
      await this.dbCategoryRepository.remove(category);
      return category;
    } catch (error: any) {
      console.error(`Error deleting category with id ${id}:`, error);
      throw new InternalError('Failed to delete category');
    }
  }
}
