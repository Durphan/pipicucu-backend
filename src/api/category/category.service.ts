import { IBaseService } from '../common/service';
import { CategoryRequestDTO } from '../models/DTO/request/categoryRequestDTO';
import { CategoryResponseDTO } from '../models/DTO/response/categoryResponseDTO';

export interface ICategoryService
  extends IBaseService<
    CategoryRequestDTO,
    CategoryRequestDTO,
    CategoryResponseDTO
  > {
  findAll(): Promise<CategoryResponseDTO[]>;
  delete(id: number): Promise<void>;
}