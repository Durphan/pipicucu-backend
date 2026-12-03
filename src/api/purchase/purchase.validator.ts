import { Unit } from '../models/entity/unit';
import { IngredientSearchResponseDTO } from '../models/DTO/response/ingredientSearchResponseDTO';
import { ValidationError } from '../../errors/appError';
import { IngredientMapper } from '../models/mappers/ingredientMapper';
import { Ingredient } from '../models/entity';

export interface IPurchaseValidator {
  validateUnit(unitId: number, units: Unit[]): Unit;
  validateIngredient(
    ingredientId: number,
    ingredients: IngredientSearchResponseDTO,
  ): Ingredient;
}

export class PurchaseValidator implements IPurchaseValidator {
  // TODO: Considerar si es necesario pasar a middleware
  constructor(private readonly _ingredientMapper: IngredientMapper) {
    this._ingredientMapper = _ingredientMapper;
  }
  validateUnit(unitId: number, units: Unit[]): Unit {
    const unit = units.find((u) => u.id === unitId);
    if (!unit) {
      throw new ValidationError(`Unit with id ${unitId} not found`);
    }
    return unit;
  }

  validateIngredient(
    ingredientId: number,
    ingredients: IngredientSearchResponseDTO,
  ): Ingredient {
    const ingredient = ingredients.data.find((i) => i.id === ingredientId);
    if (!ingredient) {
      throw new ValidationError(`Ingredient with id ${ingredientId} not found`);
    }
    return this._ingredientMapper.toEntity(ingredient);
  }
}
