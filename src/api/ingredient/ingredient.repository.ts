import { Repository } from 'typeorm';
import { IBaseRepository, ISearchByNameRepository } from '../common/repository';
import { Ingredient, Unit } from '../models/entity';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { IngredientMapper } from '../models/mappers/ingredientMapper';
import { IngredientResponseDTO } from '../models/DTO/response/ingredientResponseDTO';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedScope,
  sessionOwnedWhere,
  sessionScope,
  sessionWhere,
} from '../../config/session';

export interface IIngredientRepository
  extends IBaseRepository<Ingredient, IngredientResponseDTO | void>,
    ISearchByNameRepository<IngredientSearchResponseDTO | void, Ingredient> {
  getAllUnits(): Promise<Unit[] | void>;
}

export class IngredientRepository implements IIngredientRepository {
  constructor(
    private readonly _dbIngredientRepository: Repository<Ingredient>,
    private readonly _ingredientMapper: IngredientMapper,
  ) {}

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void> {
    try {
      const results = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.name ILIKE :search', { search: `%${search}%` })
        .andWhere(sessionOwnedScope('ingredient'), { sessionId: getSessionId() })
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

  async findByName(name: string): Promise<Ingredient | void> {
    try {
      const ingredient = await this._dbIngredientRepository.findOne({
        where: sessionWhere<Ingredient>({ name }),
      });
      return ingredient ?? undefined;
    } catch (error: any) {
      console.error(`Error finding ingredient by name ${name}:`, error);
      throw new InternalError('Could not find ingredient by name');
    }
  }

  async findById(id: number): Promise<IngredientResponseDTO | void> {
    try {
      const ingredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id })
        .andWhere(sessionOwnedScope('ingredient'), { sessionId: getSessionId() })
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
        .andWhere(sessionScope('ingredient'), { sessionId: getSessionId() })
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
      const where = sessionOwnedWhere<Ingredient>({ id });
      const owned = await this._dbIngredientRepository.findOne({
        where,
      });
      if (!owned) {
        return;
      }
      const existingIngredient = await this._dbIngredientRepository.update(
        where,
        { ...ingredient, sessionId: getSessionId() },
      );
      if (existingIngredient.affected === 0) {
        return;
      }
      const updatedIngredient = await this._dbIngredientRepository
        .createQueryBuilder('ingredient')
        .leftJoinAndSelect('ingredient.unit', 'unit')
        .where('ingredient.id = :id', { id })
        .andWhere(sessionOwnedScope('ingredient'), {
          sessionId: getSessionId(),
        })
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
        .andWhere(sessionOwnedScope('ingredient'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (existingIngredient) {
        const result = await this._dbIngredientRepository.delete(
          sessionOwnedWhere<Ingredient>({ id }),
        );
        if (result.affected === 0) {
          return;
        }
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
