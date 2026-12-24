import { CreateUnitDto, UpdateUnitDto } from '../models/DTO/request/unitRequestDTO';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';

export interface IUnitService {
  create(unit: CreateUnitDto): Promise<UnitResponseDTO>;
  findAll(): Promise<UnitResponseDTO[]>;
  findById(id: number): Promise<UnitResponseDTO | void>;
  update(id: number, unit: UpdateUnitDto): Promise<UnitResponseDTO | void>;
  delete(id: number): Promise<UnitResponseDTO | void>;
}