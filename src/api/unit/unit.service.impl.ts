import {
  CreateUnitDto,
  UpdateUnitDto,
} from '../models/DTO/request/unitRequestDTO';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';
import { Unit } from '../models/entity';
import { IUnitRepository } from './unit.repository';
import { IUnitService } from './unit.service';
import { NotFoundError, rethrow } from '../../errors/appError';
import logger from '../../config/logger';

export class UnitService implements IUnitService {
  constructor(private readonly _unitRepository: IUnitRepository) {}

  async createUnit(unitDto: CreateUnitDto): Promise<UnitResponseDTO> {
    try {
      const unit = new Unit();
      unit.name = unitDto.name;
      unit.factor = unitDto.factor;
      return await this._unitRepository.create(unit);
    } catch (error: any) {
      logger.error('Error creating unit', {
        error: error.message,
        stack: error.stack,
      });
      rethrow(error, 'Failed to create unit');
    }
  }

  async getAllUnits(): Promise<UnitResponseDTO[]> {
    return await this._unitRepository.findAll();
  }

  async getUnitById(id: number): Promise<UnitResponseDTO | void> {
    const unit = await this._unitRepository.findById(id);
    if (!unit) {
      throw new NotFoundError(`Unit with id ${id} not found`);
    }
    return unit;
  }

  async updateUnit(
    id: number,
    unitDto: UpdateUnitDto,
  ): Promise<UnitResponseDTO | void> {
    try {
      const unit = new Unit();
      if (unitDto.name !== undefined) {
        unit.name = unitDto.name;
      }
      if (unitDto.factor !== undefined) {
        unit.factor = unitDto.factor;
      }
      const updatedUnit = await this._unitRepository.update(id, unit);
      if (!updatedUnit) {
        throw new NotFoundError(`Unit with id ${id} not found`);
      }
      return updatedUnit;
    } catch (error: any) {
      logger.error('Error updating unit', {
        id,
        error: error.message,
        stack: error.stack,
      });
      rethrow(error, 'Failed to update unit');
    }
  }

  async deleteUnit(id: number): Promise<UnitResponseDTO | void> {
    const deletedUnit = await this._unitRepository.delete(id);
    if (!deletedUnit) {
      throw new NotFoundError(`Unit with id ${id} not found`);
    }
    return deletedUnit;
  }
}
