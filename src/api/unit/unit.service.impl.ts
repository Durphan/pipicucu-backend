import {
  CreateUnitDto,
  UpdateUnitDto,
} from '../models/DTO/request/unitRequestDTO';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';
import { Unit } from '../models/entity';
import { IUnitRepository } from './unit.repository';
import { IUnitService } from './unit.service';
import { NotFoundError, rethrow } from '../../errors/appError';
import { VerifyDuplicate } from '../utils/verifyDuplicate';
import logger from '../../config/logger';

export class UnitService implements IUnitService {
  constructor(private readonly _unitRepository: IUnitRepository) {}

  async create(unitDto: CreateUnitDto): Promise<UnitResponseDTO> {
    try {
      await VerifyDuplicate(unitDto.name, this._unitRepository);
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

  async findAll(): Promise<UnitResponseDTO[]> {
    return await this._unitRepository.findAll();
  }

  async findById(id: number): Promise<UnitResponseDTO | void> {
    const unit = await this._unitRepository.findById(id);
    if (!unit) {
      throw new NotFoundError(`Unit with id ${id} not found`);
    }
    return unit;
  }

  async update(
    id: number,
    unitDto: UpdateUnitDto,
  ): Promise<UnitResponseDTO | void> {
    try {
      if (unitDto.name !== undefined) {
        await VerifyDuplicate(unitDto.name, this._unitRepository, id);
      }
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

  async delete(id: number): Promise<UnitResponseDTO | void> {
    const deletedUnit = await this._unitRepository.delete(id);
    if (!deletedUnit) {
      throw new NotFoundError(`Unit with id ${id} not found`);
    }
    return deletedUnit;
  }
}
