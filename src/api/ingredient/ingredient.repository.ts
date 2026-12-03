import { Repository } from 'typeorm';
import { Ingredient, Unit } from '../models/entity';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { IngredientMapper } from '../models/mappers/ingredientMapper';
import { IngredientResponseDTO } from '../models/DTO/response/ingredientResponseDTO';
import { InternalError } from '../../errors/appError';

export interface IIngredientRepository {
  searchIngredient(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void>;
  findById(id: number): Promise<IngredientResponseDTO | void>;
  create(ingredient: Ingredient): Promise<IngredientResponseDTO | void>;
  update(
    id: number,
    ingredient: Ingredient,
  ): Promise<IngredientResponseDTO | void>;
  delete(id: number): Promise<IngredientResponseDTO | void>;
  getAllUnits(): Promise<Unit[] | void>;
}

export class IngredientRepository implements IIngredientRepository {
  constructor(
    private readonly _dbIngredientRepository: Repository<Ingredient>,
    private readonly _ingredientMapper: IngredientMapper,
  ) {}

  async searchIngredient(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void> {
    try {
      const results = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.name ILIKE :search', { search: `%${search}%` })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return this._ingredientMapper.createSearchToIngredientSearchDTO(
        results,
        search,
        page,
        limit,
      );
    } catch (error: any) {
      console.error('Error fetching all ingredients:', error);
      throw new InternalError('Internal Server Error');
    }
  }

  async findById(id: number): Promise<IngredientResponseDTO | void> {
    try {
      const ingredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id })
        .getOne();
      if (!ingredient) {
        return;
      }
      return this._ingredientMapper.toResponseDTO(ingredient);
    } catch (error: any) {
      console.error(`Error fetching ingredient with id ${id}:`, error);
      throw new InternalError(`Could not fetch ingredient`);
    }
  }

  async create(ingredient: Ingredient): Promise<IngredientResponseDTO | void> {
    try {
      await this._dbIngredientRepository.save(ingredient);
      const createdIngredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id: ingredient.id })
        .getOne();
      if (!createdIngredient) {
        throw new InternalError('Failed to retrieve the created ingredient');
      }
      return this._ingredientMapper.toResponseDTO(createdIngredient);
    } catch (error: any) {
      console.error('Error creating ingredient:', error);
      throw new InternalError('Could not create ingredient');
    }
  }

  async update(
    id: number,
    ingredient: Ingredient,
  ): Promise<IngredientResponseDTO | void> {
    try {
      const existingIngredient = await this._dbIngredientRepository.update(
        id,
        ingredient,
      );
      if (existingIngredient.affected === 0) {
        return;
      }
      const updatedIngredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id })
        .getOne();
      if (!updatedIngredient) {
        return;
      }
      return this._ingredientMapper.toResponseDTO(updatedIngredient);
    } catch (error: any) {
      console.error(`Error updating ingredient with id ${id}:`, error);
      throw new InternalError(`Could not update ingredient`);
    }
  }

  async delete(id: number): Promise<IngredientResponseDTO | void> {
    try {
      const existingIngredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id })
        .getOne();
      if (existingIngredient) {
        await this._dbIngredientRepository.delete(id);
        return this._ingredientMapper.toResponseDTO(existingIngredient);
      }
      return;
    } catch (error: any) {
      console.error(`Error deleting ingredient with id ${id}:`, error);
      throw new InternalError(`Could not delete ingredient`);
    }
  }

  async getAllUnits(): Promise<Unit[] | void> {
    try {
      const units = await this._dbIngredientRepository.manager.find(Unit);
      return units;
    } catch (error: any) {
      console.error('Error fetching all units:', error);
      throw new InternalError('Internal Server Error');
    }
  }
}
