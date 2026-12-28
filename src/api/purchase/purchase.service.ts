import {
  CreatePurchaseDto,
  UpdatePurchaseDto,
} from '../models/DTO/request/purchaseRequestDTO';
import { IBaseService } from '../common/service';
import { PurchaseResponseDTO } from '../models/DTO/response/purchaseResponseDTO';
import { PurchasePageResponseDTO } from '../models/DTO/response/purchasePageResponseDTO';
import { PurchaseItem } from '../models/entity';

export interface IPurchaseService
  extends IBaseService<
    CreatePurchaseDto,
    UpdatePurchaseDto,
    PurchaseResponseDTO | void
  > {
  create(purchase: CreatePurchaseDto): Promise<PurchaseResponseDTO>;
  findAllPaginated(
    page?: number,
    size?: number,
    sort?: string,
  ): Promise<PurchasePageResponseDTO>;
  findItemsByPurchaseId(purchaseId: number): Promise<PurchaseItem[]>;
}
