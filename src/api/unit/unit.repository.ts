import { Repository } from 'typeorm';
import { Unit } from '../models/entity';
import { UnitResponseDTO } from '../models/DTO/response/unitResponseDTO';
import { UnitMapper } from '../models/mappers/unitMapper';
import { InternalError } from '../../errors/appError';
import logger from '../../config/logger';
import { sessionOwnedWhere, sessionWhere } from '../../config/session';
import { IBaseRepository } from '../common/repository';

export interface IUnitRepository
  extends IBaseRepository<Unit, UnitResponseDTO> {
  findAll(): Promise<UnitResponseDTO[]>;
  findByName(name: string): Promise<Unit | void>;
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

  async findByName(name: string): Promise<Unit | void> {
    try {
      const unit = await this._dbUnitRepository.findOne({
        where: sessionWhere<Unit>({ name }),
      });
      return unit ?? undefined;
    } catch (error: any) {
      logger.error('Error finding unit by name', {
        name,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to find unit by name');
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