import { DataSource, In, Repository } from 'typeorm';
import { Purchase, PurchaseItem } from '../models/entity';
import { PurchaseResponseDTO } from '../models/DTO/response/purchaseResponseDTO';
import { PurchasePageResponseDTO } from '../models/DTO/response/purchasePageResponseDTO';
import { PurchaseMapper } from '../models/mappers/purchaseMapper';
import { InternalError } from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedScope,
  sessionOwnedWhere,
  sessionScope,
} from '../../config/session';
import logger from '../../config/logger';

export interface IPurchaseRepository {
  findAllPaginated(
    page: number,
    limit: number,
    sortOrder: 'ASC' | 'DESC',
  ): Promise<PurchasePageResponseDTO>;
  findById(id: number): Promise<PurchaseResponseDTO | void>;
  isOwnedByCurrentSession(id: number): Promise<boolean>;
  create(purchase: Purchase): Promise<PurchaseResponseDTO>;
  update(id: number, purchase: Purchase): Promise<PurchaseResponseDTO | void>;
  delete(id: number): Promise<PurchaseResponseDTO | void>;
  findItemsByPurchaseId(purchaseId: number): Promise<PurchaseItem[]>;
}

export class PurchaseRepository implements IPurchaseRepository {
  constructor(
    private readonly _dbPurchaseRepository: Repository<Purchase>,
    private readonly _purchaseMapper: PurchaseMapper,
    private readonly _dataSource: DataSource,
  ) {}

  async findItemsByPurchaseId(purchaseId: number): Promise<PurchaseItem[]> {
    const queryRunner = this._dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const purchaseItems = await queryRunner.manager.find(PurchaseItem, {
        where: sessionOwnedWhere<PurchaseItem>({ purchaseId }),
      });
      await queryRunner.commitTransaction();
      return purchaseItems;
    } catch (error: any) {
      await queryRunner.rollbackTransaction();
      logger.error('Error finding purchase items by purchaseId', {
        purchaseId,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to find purchase items');
    } finally {
      await queryRunner.release();
    }
  }

  async findAllPaginated(
    page: number = 0,
    limit: number = 10,
    sortOrder: 'ASC' | 'DESC' = 'DESC',
  ): Promise<PurchasePageResponseDTO> {
    try {
      const queryBuilder = this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .leftJoinAndSelect('purchaseItem.unit', 'unit')
        .andWhere(sessionScope('purchase'), { sessionId: getSessionId() })
        .orderBy('purchase.createdAt', sortOrder === 'ASC' ? 'ASC' : 'DESC');

      const [purchases, total] = await queryBuilder
        .skip(page * limit)
        .take(limit)
        .getManyAndCount();

      return this._purchaseMapper.toPaginationDTO(
        [purchases, total],
        page,
        limit,
      );
    } catch (error: any) {
      logger.error('Error fetching paginated purchases', {
        page,
        limit,
        sortOrder,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to fetch paginated purchases');
    }
  }

  async findById(id: number): Promise<PurchaseResponseDTO | void> {
    try {
      const purchase = await this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .where('purchase.id = :id', { id })
        .andWhere(sessionScope('purchase'), { sessionId: getSessionId() })
        .getOne();
      if (purchase) {
        return this._purchaseMapper.toResponseDTO(purchase);
      }
      return;
    } catch (error: any) {
      logger.error('Error fetching purchase by ID', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to fetch purchase');
    }
  }

  async isOwnedByCurrentSession(id: number): Promise<boolean> {
    try {
      const purchase = await this._dbPurchaseRepository.findOne({
        where: sessionOwnedWhere<Purchase>({ id }),
        select: ['id'],
      });
      return purchase !== null;
    } catch (error: any) {
      logger.error('Error checking purchase ownership', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to check purchase ownership');
    }
  }

  async create(purchase: Purchase): Promise<PurchaseResponseDTO> {
    const queryRunner = this._dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      for (const item of purchase.purchaseItems) {
        item.purchase = purchase;
        item.purchaseId = purchase.id;
      }

      await queryRunner.manager.save(purchase);
      await queryRunner.commitTransaction();
      const savedPurchase = await this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .where('purchase.id = :id', { id: purchase.id })
        .andWhere(sessionScope('purchase'), { sessionId: getSessionId() })
        .getOne();
      if (!savedPurchase) {
        throw new InternalError('Failed to retrieve saved purchase');
      }
      return this._purchaseMapper.toResponseDTO(savedPurchase);
    } catch (error: any) {
      await queryRunner.rollbackTransaction();
      logger.error('Error creating purchase', {
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError('Failed to create purchase');
    } finally {
      await queryRunner.release();
    }
  }

  async update(
    id: number,
    purchase: Purchase,
  ): Promise<PurchaseResponseDTO | void> {
    try {
      const where = sessionOwnedWhere<Purchase>({ id });
      const owned = await this._dbPurchaseRepository.findOne({
        where,
      });
      if (!owned) {
        return;
      }
      const itemIds = purchase.purchaseItems
        .map((item) => item.id)
        .filter((itemId) => Number.isInteger(itemId) && itemId > 0);
      if (itemIds.length > 0) {
        const ownedItems = await this._dbPurchaseRepository.manager.find(
          PurchaseItem,
          {
            where: sessionOwnedWhere<PurchaseItem>({
              id: In(itemIds),
              purchaseId: id,
            }),
            select: ['id'],
          },
        );
        if (ownedItems.length !== new Set(itemIds).size) {
          return;
        }
      }
      purchase.id = id;
      purchase.sessionId = getSessionId();
      for (const item of purchase.purchaseItems) {
        item.purchaseId = id;
        item.sessionId = getSessionId();
      }
      await this._dbPurchaseRepository.save(purchase);
      const updatedPurchase = await this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .leftJoinAndSelect('purchaseItem.unit', 'unit')
        .where('purchase.id = :id', { id })
        .andWhere(sessionOwnedScope('purchase'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (updatedPurchase) {
        return this._purchaseMapper.toResponseDTO(updatedPurchase);
      }
    } catch (error: any) {
      logger.error('Error updating purchase', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError(`Failed to update purchase`);
    }
  }

  async delete(id: number): Promise<PurchaseResponseDTO | void> {
    const queryRunner = this._dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const purchase = await this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .where('purchase.id = :id', { id })
        .andWhere(sessionOwnedScope('purchase'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (purchase) {
        purchase.purchaseItems.forEach((item) => {
          if (item.sessionId !== getSessionId()) {
            throw new InternalError(
              'Purchase item does not belong to the current session',
            );
          }
        });
        const result = await this._dbPurchaseRepository.delete(
          sessionOwnedWhere<Purchase>({ id }),
        );
        if (result.affected === 0) {
          await queryRunner.rollbackTransaction();
          return;
        }
        await queryRunner.commitTransaction();
        return this._purchaseMapper.toResponseDTO(purchase);
      }
      await queryRunner.rollbackTransaction();
      return;
    } catch (error: any) {
      await queryRunner.rollbackTransaction();
      logger.error('Error deleting purchase', {
        id,
        error: error.message,
        stack: error.stack,
      });
      throw new InternalError(`Failed to delete purchase`);
    } finally {
      await queryRunner.release();
    }
  }
}
