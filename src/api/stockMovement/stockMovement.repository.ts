import { Repository } from 'typeorm';
import { StockMovement } from '../models/entity';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionScope,
  sessionWhere,
} from '../../config/session';

export interface IStockMovementRepository {
  findById(id: number): Promise<StockMovement | void>;
  create(stockMovement: StockMovement): Promise<StockMovement | void>;
  findAllPaginated(
    page: number,
    limit: number,
  ): Promise<[StockMovement[], number]>;
}

export class StockMovementRepository implements IStockMovementRepository {
  constructor(
    private readonly _dbStockMovementRepository: Repository<StockMovement>,
  ) {}

  async findById(id: number): Promise<StockMovement | void> {
    try {
      const stockMovement = await this._dbStockMovementRepository.findOne({
        where: sessionWhere<StockMovement>({ id }),
        relations: ['ingredient', 'unit', 'stockMovementType'],
      });
      if (!stockMovement) {
        return;
      }
      return stockMovement;
    } catch (error: any) {
      console.error(`Error fetching stockMovement with id ${id}:`, error);
      throw new InternalError(`Could not fetch stockMovement`);
    }
  }

  async create(stockMovement: StockMovement): Promise<StockMovement | void> {
    try {
      await this._dbStockMovementRepository.save(stockMovement);
      const createdStockMovement = await this._dbStockMovementRepository
        .createQueryBuilder('stockmovement')
        .leftJoinAndSelect('stockmovement.ingredient', 'ingredient')
        .leftJoinAndSelect('stockmovement.unit', 'unit')
        .leftJoinAndSelect(
          'stockmovement.stockMovementType',
          'stockmovementType',
        )
        .where('stockmovement.id = :id', { id: stockMovement.id })
        .andWhere(sessionScope('stockmovement'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!createdStockMovement) {
        throw new InternalError(
          'Failed to retrieve created stock movement after saving',
        );
      }
      return createdStockMovement;
    } catch (error: any) {
      console.error('Error creating stockMovement:', error);
      throw new InternalError('Could not create stockMovement');
    }
  }

  async findAllPaginated(
    page: number,
    limit: number,
  ): Promise<[StockMovement[], number]> {
    try {
      const [stockMovements, total] = await this._dbStockMovementRepository
        .createQueryBuilder('stockmovement')
        .leftJoinAndSelect('stockmovement.ingredient', 'ingredient')
        .leftJoinAndSelect('stockmovement.unit', 'unit')
        .leftJoinAndSelect(
          'stockmovement.stockMovementType',
          'stockmovementType',
        )
        .andWhere(sessionScope('stockmovement'), { sessionId: getSessionId() })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return [stockMovements, total];
    } catch (error: any) {
      console.error('Error fetching paginated stockMovements:', error);
      throw new InternalError('Internal Server Error');
    }
  }
}
