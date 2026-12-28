import { IBaseService } from '../common/service';
import { IngredientRequestDTO } from '../models/DTO/request/ingredientRequestDTO';
import { IngredientResponseDTO } from '../models/DTO/response/ingredientResponseDTO';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { Unit } from '../models/entity';

export interface IIngredientService
  extends IBaseService<
    IngredientRequestDTO,
    IngredientRequestDTO,
    IngredientResponseDTO | void
  > {
  searchByName(
    search: string,
    page: number,
    limit: number,
  ): Promise<IngredientSearchResponseDTO | void>;
  getAllUnits(): Promise<Unit[] | void>;
}
