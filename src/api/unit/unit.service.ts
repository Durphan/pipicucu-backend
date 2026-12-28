import { IBaseService } from '../common/service';
import { CreateUnitDto, UpdateUnitDto } from '../models/DTO/request/unitRequestDTO';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';

export interface IUnitService
  extends IBaseService<CreateUnitDto, UpdateUnitDto, UnitResponseDTO | void> {
  create(unit: CreateUnitDto): Promise<UnitResponseDTO>;
  findAll(): Promise<UnitResponseDTO[]>;
}