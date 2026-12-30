import { IngredientRequestDTO } from '../models/DTO/request/ingredientRequestDTO';
import { IngredientResponseDTO } from '../models/DTO/response/ingredientResponseDTO';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { IngredientMapper } from '../models/mappers/ingredientMapper';
import { IIngredientRepository } from './ingredient.repository';
import { IIngredientService } from './ingredient.service';
import { NotFoundError } from '../../errors/appError';
import { VerifyDuplicate } from '../utils/verifyDuplicate';
import logger from '../../config/logger';
import { Unit } from '../models/entity';

export class IngredientService implements IIngredientService {
  constructor(
    private readonly _repository: IIngredientRepository,
    private readonly _ingredientMapper: IngredientMapper,
  ) {}

  async create(
    requestDTO: IngredientRequestDTO,
  ): Promise<IngredientResponseDTO | void> {
    try {
      await VerifyDuplicate(requestDTO.name, this._repository);
      const ingredient = this._ingredientMapper.requestDTOToEntity(requestDTO);
      const createdIngredient = await this._repository.create(ingredient);
      return createdIngredient;
    } catch (error: any) {
      logger.error('Error creating ingredient', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async findById(id: number): Promise<IngredientResponseDTO | void> {
    try {
      const ingredient = await this._repository.findById(id);
      if (!ingredient) {
        throw new NotFoundError(`Ingredient with id ${id} not found`);
      }
      return ingredient;
    } catch (error: any) {
      logger.error('Error fetching ingredient by ID', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void> {
    try {
      return await this._repository.searchByName(search, page, limit);
    } catch (error: any) {
      logger.error('Error searching ingredients', {
        search,
        page,
        limit,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async update(
    id: number,
    requestDTO: IngredientRequestDTO,
  ): Promise<IngredientResponseDTO | void> {
    try {
      await VerifyDuplicate(requestDTO.name, this._repository, id);
      const updatedIngredient =
        this._ingredientMapper.requestDTOToEntity(requestDTO);
      const ingredient = await this._repository.update(id, updatedIngredient);
      if (!ingredient) {
        throw new NotFoundError(`Ingredient with id ${id} not found`);
      }
      return ingredient;
    } catch (error: any) {
      logger.error('Error updating ingredient', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async delete(id: number): Promise<IngredientResponseDTO | void> {
    try {
      const ingredient = await this._repository.findById(id);
      if (!ingredient) {
        throw new NotFoundError(`Ingredient with id ${id} not found`);
      }
      await this._repository.delete(id);
      return ingredient;
    } catch (error: any) {
      logger.error('Error deleting ingredient', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async getAllUnits(): Promise<Unit[] | void> {
    try {
      return await this._repository.getAllUnits();
    } catch (error: any) {
      logger.error('Error fetching all units', {
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }
}
