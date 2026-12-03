import { Repository } from 'typeorm';
import { Category } from '../models/entity';
import { InternalError } from '../../errors/appError';

export interface ICategoryRepository {
  findById(id: number): Promise<Category | void>;
  findAll(): Promise<Category[]>;
  create(category: Category): Promise<Category>;
  update(id: number, category: Partial<Category>): Promise<Category | void>;
  delete(id: number): Promise<Category | void>;
}

export class CategoryRepository implements ICategoryRepository {
  constructor(private readonly dbCategoryRepository: Repository<Category>) {}

  async findById(id: number): Promise<Category | void> {
    try {
      const category = await this.dbCategoryRepository.findOneBy({ id });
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
      return await this.dbCategoryRepository.find();
    } catch (error: any) {
      console.error('Error finding all categories:', error);
      throw new InternalError('Failed to find categories');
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
      await this.dbCategoryRepository.update(id, category);
      const updatedCategory = await this.findById(id);
      return updatedCategory;
    } catch (error: any) {
      console.error(`Error updating category with id ${id}:`, error);
      throw new InternalError('Failed to update category');
    }
  }

  async delete(id: number): Promise<Category | void> {
    try {
      const category = await this.findById(id);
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
