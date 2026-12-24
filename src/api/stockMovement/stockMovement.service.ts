import { StockMovementRequestDTO } from '../models/DTO/request/stockMovementRequestDTO';
import { StockMovementResponseDTO } from '../models/DTO/response/stockMovementResponseDTO';
import { StockMovementPaginationDTO } from '../models/DTO/response/stockMovementPaginationDTO';
import { Line } from '../models/entity';

export interface IStockMovementService {
  create(
    requestDTO: StockMovementRequestDTO,
  ): Promise<StockMovementResponseDTO | void>;
  findById(id: number): Promise<StockMovementResponseDTO | void>;
  findAllPaginated(
    page: number,
    limit: number,
  ): Promise<StockMovementPaginationDTO>;
  createStockMovementForOrderLine(
    line: Line,
    isUpdate?: boolean,
    previousQuantity?: number,
  ): Promise<void>;
}
