import { LineResponseDTO } from '../models/DTO/response/lineResponeDTO';
import { LineSearchResponseDTO } from '../models/DTO/response/lineSearchResponseDTO';
import { Line } from '../models/entity/line';
import { ILineRepository } from './line.repository';
import { ILineService } from './line.service';
import { NotFoundError, rethrow } from '../../errors/appError';

export class LineService implements ILineService {
  constructor(private readonly _lineRepository: ILineRepository) {}

  async changeStateLine(
    lineId: number,
    stateId: number,
  ): Promise<LineResponseDTO | void> {
    try {
      const line = await this._lineRepository.changeStateLine(
        lineId,
        stateId,
      );
      if (!line) {
        throw new NotFoundError(`Line with id ${lineId} not found`);
      }
      return line;
    } catch (error: any) {
      console.error(`Error changing state of line with id ${lineId}:`, error);
      rethrow(error, 'Failed to change line state');
    }
  }

  async findById(id: number): Promise<LineResponseDTO | void> {
    try {
      const line = await this._lineRepository.findById(id);
      if (!line) {
        throw new NotFoundError(`Line with id ${id} not found`);
      }
      return line;
    } catch (error: any) {
      console.error(`Error fetching line with id ${id}:`, error);
      rethrow(error, 'Failed to fetch line');
    }
  }

  async getLinesByOrderId(orderId: number): Promise<LineResponseDTO[]> {
    try {
      return await this._lineRepository.getLinesByOrderId(orderId);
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
      return await this._lineRepository.getLinesByState(stateId, page, limit);
    } catch (error: any) {
      console.error(`Error fetching lines with state ${stateId}:`, error);
      rethrow(error, 'Failed to fetch lines by state');
    }
  }

  async deleteLines(lines: Line[]): Promise<void> {
    try {
      const lineIds = lines.map(line => line.id);
      await this._lineRepository.deleteLines(lineIds);
    } catch (error: any) {
      console.error('Error deleting lines:', error);
      rethrow(error, 'Failed to delete lines');
    }
  }
}
