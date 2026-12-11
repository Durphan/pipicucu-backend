import {
  CreatePurchaseDto,
  UpdatePurchaseDto,
} from '../models/DTO/request/purchaseRequestDTO';
import { PurchaseResponseDTO } from '../models/DTO/response/purchaseResponseDTO';
import { PurchasePageResponseDTO } from '../models/DTO/response/purchasePageResponseDTO';
import { PurchaseItem } from '../models/entity';
import { IPurchaseRepository } from './purchase.repository';
import { IPurchaseService } from './purchase.service';
import {
  ValidationError,
  NotFoundError,
  rethrow,
} from '../../errors/appError';
import logger from '../../config/logger';
import {
  CreatePurchaseStrategy,
  UpdatePurchaseStrategy,
} from './purchase.strategy';

export class PurchaseService implements IPurchaseService {
  constructor(
    private readonly _purchaseRepository: IPurchaseRepository,
    private readonly _createStrategy: CreatePurchaseStrategy,
    private readonly _updateStrategy: UpdatePurchaseStrategy,
  ) {}

  async findItemsByPurchaseId(purchaseId: number): Promise<PurchaseItem[]> {
    return await this._purchaseRepository.findItemsByPurchaseId(purchaseId);
  }

  async createPurchase(
    purchaseDto: CreatePurchaseDto,
  ): Promise<PurchaseResponseDTO> {
    try {
      return await this._createStrategy.execute(purchaseDto);
    } catch (error: any) {
      logger.error('Error creating purchase with items', {
        error: error.message,
        stack: error.stack,
      });
      rethrow(error, 'Failed to create purchase');
    }
  }

  async getAllPurchases(
    page: number = 0,
    size: number = 10,
    sort: string = 'date_desc',
  ): Promise<PurchasePageResponseDTO> {
    if (page < 0 || size < 1 || size > 100) {
      throw new ValidationError(
        page < 0 ? 'Page must be >= 0' : 'Size must be between 1 and 100',
      );
    }

    const sortOrder = sort.includes('_asc') ? 'ASC' : 'DESC';

    return await this._purchaseRepository.findAllPaginated(
      page,
      size,
      sortOrder,
    );
  }

  async getPurchaseById(id: number): Promise<PurchaseResponseDTO | void> {
    const purchase = await this._purchaseRepository.findById(id);
    if (!purchase) {
      throw new NotFoundError(`Purchase with id ${id} not found`);
    }
    return purchase;
  }

  async updatePurchase(
    id: number,
    purchaseDto: UpdatePurchaseDto,
  ): Promise<PurchaseResponseDTO | void> {
    try {
      return await this._updateStrategy.execute(purchaseDto, id);
    } catch (error: any) {
      logger.error('Error updating purchase', {
        id,
        error: error.message,
        stack: error.stack,
      });
      rethrow(error, 'Failed to update purchase');
    }
  }

  async deletePurchase(id: number): Promise<PurchaseResponseDTO | void> {
    const purchase = await this._purchaseRepository.delete(id);
    if (!purchase) {
      throw new NotFoundError(`Purchase with id ${id} not found`);
    }
    return purchase;
  }
}
