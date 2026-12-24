import { IngredientRequestDTO } from '../models/DTO/request/ingredientRequestDTO';
import { IngredientResponseDTO } from '../models/DTO/response/ingredientResponseDTO';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { Unit } from '../models/entity';

export interface IIngredientService {
  create(
    requestDTO: IngredientRequestDTO,
  ): Promise<IngredientResponseDTO | void>;
  findById(id: number): Promise<IngredientResponseDTO | void>;
  searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void>;
  update(
    id: number,
    requestDTO: IngredientRequestDTO,
  ): Promise<IngredientResponseDTO | void>;
  delete(id: number): Promise<IngredientResponseDTO | void>;
  getAllUnits(): Promise<Unit[] | void>;
}
