import {
  CreatePurchaseDto,
  UpdatePurchaseDto,
} from '../models/DTO/request/purchaseRequestDTO';
import { PurchaseResponseDTO } from '../models/DTO/response/purchaseResponseDTO';
import { PurchasePageResponseDTO } from '../models/DTO/response/purchasePageResponseDTO';
import { PurchaseItem } from '../models/entity';

export interface IPurchaseService {
  create(purchase: CreatePurchaseDto): Promise<PurchaseResponseDTO>;
  findAllPaginated(
    page?: number,
    size?: number,
    sort?: string,
  ): Promise<PurchasePageResponseDTO>;
  findById(id: number): Promise<PurchaseResponseDTO | void>;
  update(
    id: number,
    purchase: UpdatePurchaseDto,
  ): Promise<PurchaseResponseDTO | void>;
  findItemsByPurchaseId(purchaseId: number): Promise<PurchaseItem[]>;
  delete(id: number): Promise<PurchaseResponseDTO | void>;
}
