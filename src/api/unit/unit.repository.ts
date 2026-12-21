import { Repository } from 'typeorm';
import { Unit } from '../models/entity';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';
import { UnitMapper } from '../models/mappers/unitMapper';
import { InternalError } from '../../errors/appError';
import logger from '../../config/logger';
import { sessionOwnedWhere, sessionWhere } from '../../config/session';

export interface IUnitRepository {
  findAll(): Promise<UnitResponseDTO[]>;
  findById(id: number): Promise<UnitResponseDTO | void>;
  create(unit: Unit): Promise<UnitResponseDTO>;
  update(id: number, unit: Unit): Promise<UnitResponseDTO | void>;
  delete(id: number): Promise<UnitResponseDTO | void>;
}

export class UnitRepository implements IUnitRepository {
  constructor(
    private readonly _dbUnitRepository: Repository<Unit>,
    private readonly _unitMapper: UnitMapper,
  ) {}

  async findAll(): Promise<UnitResponseDTO[]> {
    try {
      const units = await this._dbUnitRepository.find({
        where: sessionWhere<Unit>({}),
      });
      return units.map(unit => this._unitMapper.toResponseDTO(unit));
    } catch (error: any) {
      logger.error('Error fetching all units', { error: error.message, stack: error.stack });
      throw new InternalError('Failed to fetch units');
    }
  }

  async findById(id: number): Promise<UnitResponseDTO | void> {
    try {
      const unit = await this._dbUnitRepository.findOneBy(sessionWhere<Unit>({ id }));
      if (unit) {
        return this._unitMapper.toResponseDTO(unit);
      }
      return;
    } catch (error: any) {
      logger.error('Error fetching unit by ID', { id, error: error.message, stack: error.stack });
      throw new InternalError('Failed to fetch unit');
    }
  }

  async create(unit: Unit): Promise<UnitResponseDTO> {
    try {
      const savedUnit = await this._dbUnitRepository.save(unit);
      return this._unitMapper.toResponseDTO(savedUnit);
    } catch (error: any) {
      logger.error('Error creating unit', { error: error.message, stack: error.stack });
      throw new InternalError('Failed to create unit');
    }
  }

  async update(id: number, unit: Unit): Promise<UnitResponseDTO | void> {
    try {
      const existingUnit = await this._dbUnitRepository.update(
        sessionOwnedWhere<Unit>({ id }),
        unit,
      );
      if (existingUnit.affected === 0) {
        return;
      }
      const updatedUnit = await this._dbUnitRepository.findOneBy({ id });
      if (updatedUnit) {
        return this._unitMapper.toResponseDTO(updatedUnit);
      }
    } catch (error: any) {
      logger.error('Error updating unit', { id, error: error.message, stack: error.stack });
      throw new InternalError(`Failed to update unit`);
    }
  }

  async delete(id: number): Promise<UnitResponseDTO | void> {
    try {
      const unit = await this._dbUnitRepository.findOneBy(sessionOwnedWhere<Unit>({ id }));
      if (unit) {
        await this._dbUnitRepository.delete(id);
        return this._unitMapper.toResponseDTO(unit);
      }
      return;
    } catch (error: any) {
      logger.error('Error deleting unit', { id, error: error.message, stack: error.stack });
      throw new InternalError(`Failed to delete unit`);
    }
  }
}