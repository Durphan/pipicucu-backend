import { Category } from '../models/entity';
import { CategoryRequestDTO } from '../models/DTO/request/categoryRequestDTO';
import { CategoryResponseDTO } from '../models/DTO/response/categoryResponseDTO';
import { ICategoryRepository } from './category.repository';
import { ICategoryService } from './category.service';
import { NotFoundError } from '../../errors/appError';
import { VerifyDuplicate } from '../utils/verifyDuplicate';

export class CategoryService implements ICategoryService {
  constructor(private readonly _categoryRepository: ICategoryRepository) {}

  async create(categoryRequest: CategoryRequestDTO): Promise<CategoryResponseDTO> {
    await VerifyDuplicate(categoryRequest.name, this._categoryRepository);
    const category = new Category();
    category.name = categoryRequest.name;
    const createdCategory = await this._categoryRepository.create(category);
    return new CategoryResponseDTO(createdCategory);
  }

  async findAll(): Promise<CategoryResponseDTO[]> {
    const categories = await this._categoryRepository.findAll();
    return categories.map(category => new CategoryResponseDTO(category));
  }

  async findById(id: number): Promise<CategoryResponseDTO> {
    const category = await this._categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundError(`Category with id ${id} not found`);
    }
    return new CategoryResponseDTO(category);
  }

  async update(
    id: number,
    categoryRequest: CategoryRequestDTO,
  ): Promise<CategoryResponseDTO> {
    await VerifyDuplicate(
      categoryRequest.name,
      this._categoryRepository,
      id,
    );
    const updatedCategory = await this._categoryRepository.update(id, {
      name: categoryRequest.name,
    });
    if (!updatedCategory) {
      throw new NotFoundError(`Category with id ${id} not found`);
    }
    return new CategoryResponseDTO(updatedCategory);
  }

  async delete(id: number): Promise<void> {
    const category = await this._categoryRepository.delete(id);
    if (!category) {
      throw new NotFoundError(`Category with id ${id} not found`);
    }
  }
}