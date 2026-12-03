import { DataSource, Repository } from 'typeorm';
import { Purchase, PurchaseItem } from '../models/entity';
import { PurchaseResponseDTO } from '../models/DTO/response/purchaseResponseDTO';
import { PurchasePageResponseDTO } from '../models/DTO/response/purchasePageResponseDTO';
import { PurchaseMapper } from '../models/mappers/purchaseMapper';
import { InternalError } from '../../errors/appError';
import logger from '../../config/logger';

export interface IPurchaseRepository {
  findAllPaginated(
    page: number,
    size: number,
    sortOrder: 'ASC' | 'DESC',
  ): Promise<PurchasePageResponseDTO>;
  findById(id: number): Promise<PurchaseResponseDTO | void>;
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
        where: {
          purchaseId,
        },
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
    size: number = 10,
    sortOrder: 'ASC' | 'DESC' = 'DESC',
  ): Promise<PurchasePageResponseDTO> {
    try {
      const queryBuilder = this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .leftJoinAndSelect('purchaseItem.unit', 'unit')
        .orderBy('purchase.createdAt', sortOrder === 'ASC' ? 'ASC' : 'DESC');

      const [purchases, total] = await queryBuilder
        .skip(page * size)
        .take(size)
        .getManyAndCount();

      return this._purchaseMapper.toPaginationDTO(
        [purchases, total],
        page,
        size,
      );
    } catch (error: any) {
      logger.error('Error fetching paginated purchases', {
        page,
        size,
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
      purchase.id = id;
      for (const item of purchase.purchaseItems) {
        item.purchaseId = id;
      }
      await this._dbPurchaseRepository.save(purchase);
      const updatedPurchase = await this._dbPurchaseRepository
        .createQueryBuilder('purchase')
        .leftJoinAndSelect('purchase.purchaseItems', 'purchaseItem')
        .leftJoinAndSelect('purchase.provider', 'provider')
        .leftJoinAndSelect('purchaseItem.ingredient', 'ingredient')
        .where('purchase.id = :id', { id })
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
        .getOne();
      if (purchase) {
        await this._dbPurchaseRepository.delete(id);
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
