import { Request, Response, NextFunction } from 'express';
import { IStockMovementService } from './stockMovement.service';
import { ValidationError } from '../../errors/appError';

export class StockMovementController {
  constructor(private readonly stockMovementService: IStockMovementService) {}

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        throw new ValidationError('Invalid stock movement ID');
      }
      const stockMovement =
        await this.stockMovementService.getStockMovementById(id);
      if (stockMovement) {
        res.status(200).json(stockMovement);
      } else {
        res.status(404).json({ message: 'Stock movement not found' });
      }
    } catch (error: any) {
      next(error);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number.parseInt(req.query.page as string) || 1;
      const limit = Number.parseInt(req.query.limit as string) || 10;
      if (page < 1 || limit < 1) {
        res.status(400).json({ message: 'Invalid page or limit' });
        return;
      }
      const stockMovements =
        await this.stockMovementService.getStockMovementsPaginated(page, limit);
      res.status(200).json(stockMovements);
    } catch (error: any) {
      next(error);
    }
  }
}
