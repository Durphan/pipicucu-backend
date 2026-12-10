import { In, Repository } from 'typeorm';
import { Line, State, Transition, TransitionType } from '../models/entity';
import { LineResponseDTO } from '../models/DTO/response/lineResponeDTO';
import { LineMapper } from '../models/mappers/lineMapper';
import { LineSearchResponseDTO } from '../models/DTO/response/lineSearchResponseDTO';
import { NotFoundError, rethrow } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedScope,
  sessionOwnedWhere,
  sessionScope,
} from '../../config/session';

export interface ILineRepository {
  changeStateLine(
    lineId: number,
    state: number,
  ): Promise<LineResponseDTO | void>;
  findById(id: number): Promise<LineResponseDTO | void>;
  getLinesByOrderId(orderId: number): Promise<LineResponseDTO[]>;
  getLinesByState(
    stateId: number,
    page: number,
    limit: number,
  ): Promise<LineSearchResponseDTO>;
  deleteLines(lineIds: number[]): Promise<void>;
}

export class LineRepository implements ILineRepository {
  constructor(
    private readonly _dbLineRepository: Repository<Line>,
    private readonly _dbStateRepository: Repository<State>,
    private readonly _dbTransitionRepository: Repository<Transition>,
    private readonly _dbTransitionTypeRepository: Repository<TransitionType>,
    private readonly _lineMapper: LineMapper,
  ) {}

  async changeStateLine(
    lineId: number,
    stateId: number,
  ): Promise<LineResponseDTO | void> {
    try {
      const line = await this._dbLineRepository
        .createQueryBuilder('line')
        .where('line.id = :lineId', { lineId })
        .leftJoinAndSelect('line.order', 'order')
        .andWhere(sessionOwnedScope('line'), {
          sessionId: getSessionId(),
        })
        .andWhere(sessionOwnedScope('order'), {
          sessionId: getSessionId(),
        })
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('line.product', 'product')
        .getOne();
      if (!line) {
        return;
      }
      const newstate = await this._dbStateRepository.findOne({
        where: { id: stateId },
      });
      if (!newstate) {
        throw new NotFoundError(`State with id ${stateId} not found`);
      }
      const transitionType = await this._dbTransitionTypeRepository.findOne({
        where: { name: 'Line State Transition' },
      });
      if (!transitionType) {
        throw new Error('Transition type "Line State Transition" not found');
      }
      await this._dbTransitionRepository
        .createQueryBuilder('transition')
        .insert()
        .values({
          transitionType: transitionType,
          createdAt: new Date(),
          toState: newstate,
          transitionatorId: line.id,
          duration: Date.now() - line.createdAt.getTime(),
        })
        .execute();
      await this._dbLineRepository.save(line);
      return this._lineMapper.toResponseDTO(line);
    } catch (error: any) {
      console.error(`Error changing state of line with id ${lineId}:`, error);
      rethrow(error, 'Failed to change line state');
    }
  }

  async findById(id: number): Promise<LineResponseDTO | void> {
    try {
      const line = await this._dbLineRepository
        .createQueryBuilder('line')
        .leftJoinAndSelect('line.order', 'order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('line.product', 'product')
        .leftJoinAndSelect('product.recipe', 'recipe')
        .leftJoinAndSelect('recipe.recipeIngredient', 'recipeIngredient')
        .leftJoinAndSelect('recipeIngredient.ingredient', 'ingredient')
        .leftJoinAndSelect('recipeIngredient.unit', 'unit')
        .where('line.id = :id', { id })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .getOne();
      if (!line) {
        return;
      }
      return this._lineMapper.toResponseDTO(line);
    } catch (error: any) {
      console.error(`Error fetching line with id ${id}:`, error);
      rethrow(error, 'Failed to fetch line');
    }
  }

  async getLinesByOrderId(orderId: number): Promise<LineResponseDTO[]> {
    try {
      const lines = await this._dbLineRepository
        .createQueryBuilder('line')
        .leftJoinAndSelect('line.order', 'order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('line.product', 'product')
        .where('order.id = :orderId', { orderId })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .getMany();
      return lines.map((line) => this._lineMapper.toResponseDTO(line));
    } catch (error: any) {
      console.error(
        `Error fetching lines for order with id ${orderId}:`,
        error,
      );
      rethrow(error, 'Failed to fetch lines for order');
    }
  }

  async getLinesByState(
    stateId: number,
    page: number,
    limit: number,
  ): Promise<LineSearchResponseDTO> {
    try {
      const linesAndCount = await this._dbLineRepository
        .createQueryBuilder('line')
        .leftJoinAndSelect('line.order', 'order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('line.product', 'product')
        .leftJoin('order.state', 'state')
        .where('state.id = :stateId', { stateId })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return this._lineMapper.toSearchResponseDTO(linesAndCount, page, limit);
    } catch (error: any) {
      console.error(`Error fetching lines by state with id ${stateId}:`, error);
      rethrow(error, 'Failed to fetch lines by state');
    }
  }

  async deleteLines(lineIds: number[]): Promise<void> {
    try {
      if (lineIds.length === 0) {
        return;
      }
      const owned = await this._dbLineRepository.find({
        where: sessionOwnedWhere<Line>({ id: In(lineIds) }),
        select: ['id'],
      });
      if (owned.length === 0) {
        return;
      }
      await this._dbLineRepository.delete(
        sessionOwnedWhere<Line>({ id: In(owned.map((line) => line.id)) }),
      );
    } catch (error: any) {
      console.error('Error deleting lines:', error);
      rethrow(error, 'Failed to delete lines');
    }
  }
}
