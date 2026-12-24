import { In, Repository } from 'typeorm';
import {
  Line,
  Order,
  State,
  Transition,
  TransitionType,
} from '../models/entity';
import { OrderMapper } from '../models/mappers/orderMapper';
import { OrderSearchResponseDTO } from '../models/DTO/response/orderSearchResponseDTO';
import { OrderResponseDTO } from '../models/DTO/response/orderResponseDTO';
import { ComandaResponseDTO } from '../models/DTO/response/comandaResponseDTO';
import {
  KitchenOrderResponseDTO,
  KitchenOrderItemDTO,
} from '../models/DTO/response/kitchenOrderResponseDTO';
import { InternalError, NotFoundError} from '../../errors/appError';
import {
  getSessionId,
  sessionOwnedScope,
  sessionOwnedWhere,
  sessionScope,
  verifyOwnership,
} from '../../config/session';

export interface IOrderRepository {
  create(order: Partial<Order>): Promise<OrderResponseDTO>;

  getOrdersByClientName(
    clientName: string,
    page?: number,
    limit?: number,
  ): Promise<OrderSearchResponseDTO>;

  getOrdersByState(
    stateId: number,
    page?: number,
    limit?: number,
  ): Promise<OrderSearchResponseDTO>;

  findById(id: number): Promise<OrderResponseDTO | void>;

  getOwnedById(id: number): Promise<OrderResponseDTO | void>;

  update(
    id: number,
    newOrder: Partial<Order>,
  ): Promise<OrderResponseDTO | void>;

  delete(id: number): Promise<OrderResponseDTO | void>;

  changeStateOrder(
    orderId: number,
    stateId: number,
  ): Promise<OrderResponseDTO | void>;

  getComanda(page?: number, limit?: number): Promise<ComandaResponseDTO>;

  getKitchenOrders(
    page?: number,
    limit?: number,
    productId?: number,
  ): Promise<KitchenOrderResponseDTO>;
}

export class OrderRepository implements IOrderRepository {
  constructor(
    private readonly _dbOrderRepository: Repository<Order>,
    private readonly _dbStateRepository: Repository<State>,
    private readonly _dbTransitionRepository: Repository<Transition>,
    private readonly _dbTransitionTypeRepository: Repository<TransitionType>,
    private readonly _orderMapper: OrderMapper,
  ) {}

  async create(order: Partial<Order>): Promise<OrderResponseDTO> {
    try {
      const createdOrder = await this._dbOrderRepository.save(order);
      return this._orderMapper.orderToOrderResponseDTO(createdOrder);
    } catch (error: any) {
      console.error('Error creating order:', error);
      throw new InternalError('Could not create order');
    }
  }

  async getOrdersByClientName(
    clientName: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<OrderSearchResponseDTO> {
    try {
      const orders = await this._dbOrderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('order.state', 'state')
        .where('client.name ILIKE :name', { name: `%${clientName}%` })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return this._orderMapper.ordersToOrderSearchResponseDTO(
        orders,
        clientName,
        page,
        limit,
      );
    } catch (error: any) {
      console.error('Error fetching orders by client name: ', error.message);
      throw new InternalError('Could not fetch orders by client name');
    }
  }

  async getOrdersByState(
    stateId: number,
    page: number = 1,
    limit: number = 10,
  ): Promise<OrderSearchResponseDTO> {
    try {
      const state = await this._dbStateRepository
        .createQueryBuilder('state')
        .where('state.id = :id', { id: stateId })
        .getOne();
      if (!state) {
        throw new NotFoundError(`State with id ${stateId} not found`);
      }
      const orders = await this._dbOrderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('order.state', 'state')
        .where('state.id = :stateId', { stateId })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();
      return this._orderMapper.ordersToOrderSearchResponseDTO(
        orders,
        state.name,
        page,
        limit,
      );
    } catch (error: any) {
      console.error('Error fetching orders by state: ', error);
      throw new InternalError('Could not fetch orders by state');
    }
  }

  async findById(id: number): Promise<OrderResponseDTO | void> {
    try {
      const order = await this._dbOrderRepository
        .createQueryBuilder('order')
        .innerJoinAndSelect('order.client', 'client')
        .innerJoinAndSelect('order.state', 'state')
        .innerJoinAndSelect('order.lines', 'line')
        .innerJoinAndSelect('line.product', 'product')
        .innerJoinAndSelect('product.productType', 'productType')
        .where('order.id = :id', { id })
        .andWhere(sessionScope('order'), { sessionId: getSessionId() })
        .getOne();

      if (!order) return;
      return this._orderMapper.orderToOrderResponseDTO(order);
    } catch (error: any) {
      console.error('Error fetching order by ID: ', error);
      throw new InternalError('Could not fetch order by ID');
    }
  }

  async getOwnedById(id: number): Promise<OrderResponseDTO | void> {
    try {
      const order = await this._dbOrderRepository
        .createQueryBuilder('order')
        .innerJoinAndSelect('order.client', 'client')
        .innerJoinAndSelect('order.state', 'state')
        .innerJoinAndSelect('order.lines', 'line')
        .innerJoinAndSelect('line.product', 'product')
        .innerJoinAndSelect('product.productType', 'productType')
        .where('order.id = :id', { id })
        .andWhere(sessionOwnedScope('order'), {
          sessionId: getSessionId(),
        })
        .getOne();

      if (!order) return;
      return this._orderMapper.orderToOrderResponseDTO(order);
    } catch (error: any) {
      console.error('Error fetching owned order by ID: ', error);
      throw new InternalError('Could not fetch order by ID');
    }
  }

  async changeStateOrder(
    orderId: number,
    stateId: number,
  ): Promise<OrderResponseDTO | void> {
    try {
      const order = await this._dbOrderRepository
        .createQueryBuilder('order')
        .leftJoinAndSelect('order.client', 'client')
        .leftJoinAndSelect('order.state', 'state')
        .leftJoinAndSelect('order.lines', 'line')
        .leftJoinAndSelect('line.product', 'product')
        .leftJoinAndSelect('product.productType', 'productType')
        .where('order.id = :id', { id: orderId })
        .andWhere(sessionOwnedScope('order'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!order) {
        return;
      }
      order.lines.forEach(verifyOwnership);
      const state = await this._dbStateRepository.findOne({
        where: { id: stateId },
      });
      if (!state) {
        throw new NotFoundError(`State with id ${stateId} not found`);
      }
      order.state = state;
      const transitionType = await this._dbTransitionTypeRepository.findOne({
        where: { id: 1 },
      });
      if (!transitionType) {
        throw new NotFoundError(
          'Transition type "Order State Transition" not found',
        );
      }
      await this._dbTransitionRepository
        .createQueryBuilder('transition')
        .insert()
        .values({
          transitionType: transitionType,
          createdAt: new Date(),
          fromState: order.state,
          toState: state,
          transitionatorId: order.id,
          duration: Date.now() - order.createdAt.getTime(),
        })
        .execute();
      await this._dbOrderRepository.save(order);
      return this._orderMapper.orderToOrderResponseDTO(order);
    } catch (error: any) {
      console.error('Error changing order state: ', error);
      throw new InternalError('Could not change order state');
    }
  }

  async getComanda(
    page: number = 1,
    limit: number = 10,
  ): Promise<ComandaResponseDTO> {
    try {
      const offset = (page - 1) * limit;
      const query = `
        WITH recipe_cte AS (
          SELECT
            r.id AS "recipeId",
            json_agg(
              json_build_object(
                'ingredientId', i.id,
                'ingredientName', i.name,
                'unitId', u.id,
                'unitName', u.name,
                'quantity', ri.quantity
              )
            ) AS recipe
          FROM "Recipe" r
          INNER JOIN "RecipeIngredient" ri ON ri."recipeId" = r.id
          INNER JOIN "Ingredient" i ON i.id = ri."ingredientId"
          INNER JOIN "Unit" u ON u.id = ri."unitId"
          GROUP BY r.id
        ),
        line_cte AS (
          select
            l.id AS "lineId",
            l."orderId" as "orderId",
            l.quantity,
            p.id AS "productId",
            p.name AS "productName",
            p."recipeId",
            r.recipe
          FROM "Line" l
          INNER JOIN "Product" p ON p.id = l."productId"
          LEFT JOIN recipe_cte r ON r."recipeId" = p."recipeId"
        ),
        order_cte AS (
          SELECT
            o.id AS "orderId",
            c.id AS "clientId",
            o."stateId",
            c.name AS "clientName",
            json_agg(
              json_build_object(
                'lineId', l."lineId",
                'quantity', l.quantity,
                'productId', l."productId",
                'productName', l."productName",
                'recipe', l.recipe
              )
            ) AS lines
          FROM "Order" o
          INNER JOIN "Client" c ON c.id = o."clientId"
          INNER JOIN line_cte l ON l."orderId" = o.id
          INNER JOIN "Line" ln ON ln."orderId" = o.id AND ln."productId" = l."productId"
          WHERE (o."sessionId" = $3 OR o."sessionId" IS NULL)
          GROUP BY o.id, c.id, c.name
        )
        SELECT * FROM order_cte as octe
        WHERE octe."stateId" = 2
        LIMIT $1 OFFSET $2
      `;
      const rawData = await this._dbOrderRepository.query(query, [
        limit,
        offset,
        getSessionId(),
      ]);

      const countQuery = `
        WITH recipe_cte AS (
          SELECT r.id AS "recipeId"
          FROM "Recipe" r
          GROUP BY r.id
        ),
        line_cte AS (
          select l.id AS "lineId", l."orderId" as "orderId", p.id AS "productId"
          FROM "Line" l
          INNER JOIN "Product" p ON p.id = l."productId"
          LEFT JOIN recipe_cte r ON r."recipeId" = p."recipeId"
        ),
        order_cte AS (
          SELECT o.id AS "orderId", o."stateId"
          FROM "Order" o
          INNER JOIN "Client" c ON c.id = o."clientId"
          INNER JOIN line_cte l ON l."orderId" = o.id
          WHERE (o."sessionId" = $1 OR o."sessionId" IS NULL)
          GROUP BY o.id, c.id, c.name
        )
        SELECT COUNT(*) as total FROM order_cte as octe
        WHERE octe."stateId" = 2
      `;
      const countResult = await this._dbOrderRepository.query(countQuery, [
        getSessionId(),
      ]);
      const total = parseInt(countResult[0].total, 10);

      return this._orderMapper.ordersToComandaResponseDTO(
        rawData,
        total,
        page,
        limit,
      );
    } catch (error: any) {
      console.error('Error fetching comanda: ', error);
      throw new InternalError('Could not fetch comanda');
    }
  }

  async getKitchenOrders(
    page = 1,
    limit = 10,
    productId?: number,
  ): Promise<KitchenOrderResponseDTO> {
    const offset = (page - 1) * limit;
    try {
      let query = `
      SELECT
        l."orderId",
        l.id AS "lineId",
        gs.n AS "preparationId",
        p.id AS "productId",
        p.name AS "productName",
        l.quantity,
        json_agg(
          json_build_object(
            'ingredientId', ri."ingredientId",
            'ingredientName', i.name,
            'quantity', ri.quantity,
            'unitName', u.name
          )
        ) AS "recipeIngredients"
      FROM "Line" l
      INNER JOIN "Order" o ON o.id = l."orderId"
      INNER JOIN "Product" p ON p.id = l."productId"
      INNER JOIN "Recipe" r ON r.id = p."recipeId"
      LEFT JOIN "RecipeIngredient" ri ON ri."recipeId" = r.id
      LEFT JOIN "Ingredient" i ON i.id = ri."ingredientId"
      LEFT JOIN "Unit" u ON u.id = ri."unitId"
      JOIN generate_series(1, l.quantity) AS gs(n) ON true
      WHERE o."stateId" = $1
      `;
      const queryParams: any[] = [2, limit, offset];
      if (productId) {
        query += ` AND p.id = $${queryParams.length + 1}`;
        queryParams.push(productId);
      }
      query += ` AND (o."sessionId" = $${queryParams.length + 1} OR o."sessionId" IS NULL)`;
      queryParams.push(getSessionId());
      query += `
      GROUP BY l."orderId", l.id, gs.n, p.id, p.name, l.quantity, o."deliveryTime"
      ORDER BY o."deliveryTime" DESC, l.id, gs.n
      LIMIT $2 OFFSET $3
      `;
      const rawData = await this._dbOrderRepository.query(query, queryParams);

      let countQuery = `
      SELECT COUNT(*) AS total
      FROM (
        SELECT l.id, gs.n
        FROM "Line" l
        INNER JOIN "Order" o ON o.id = l."orderId"
        INNER JOIN "Product" p ON p.id = l."productId"
        INNER JOIN "Recipe" r ON r.id = p."recipeId"
        JOIN generate_series(1, l.quantity) AS gs(n) ON true
        WHERE o."stateId" = $1
      `;
      const countQueryParams: any[] = [2];
      if (productId) {
        countQuery += `    AND p.id = $${countQueryParams.length + 1}\n`;
        countQueryParams.push(productId);
      }
      countQuery += `    AND (o."sessionId" = $${countQueryParams.length + 1} OR o."sessionId" IS NULL)\n`;
      countQueryParams.push(getSessionId());
      countQuery += `        GROUP BY l.id, gs.n
      ) AS sub`;

      const totalResult = await this._dbOrderRepository.query(
        countQuery,
        countQueryParams,
      );
      const total = parseInt(totalResult[0].total, 10);
      const items = (rawData ?? []).map(
        (row: any) =>
          new KitchenOrderItemDTO(
            row.orderId,
            row.lineId,
            row.preparationId,
            row.productId,
            row.productName,
            row.quantity,
            row.recipeIngredients ?? [],
          ),
      );
      return new KitchenOrderResponseDTO(items, total, page, limit);
    } catch (error: any) {
      console.error('Error fetching kitchen orders:', error.message);
      throw new InternalError('Could not fetch kitchen orders');
    }
  }

  async update(
    id: number,
    newOrder: Partial<Order>,
  ): Promise<OrderResponseDTO | void> {
    try {
      newOrder.id = id;
      newOrder.sessionId = getSessionId();
      const owned = await this._dbOrderRepository.findOne({
        where: sessionOwnedWhere<Order>({ id }),
      });
      if (!owned) {
        return;
      }
      const lineIds = (newOrder.lines ?? [])
        .map((line) => line.id)
        .filter((lineId) => Number.isInteger(lineId) && lineId > 0);
      if (lineIds.length > 0) {
        const ownedLines = await this._dbOrderRepository.manager.find(Line, {
          where: sessionOwnedWhere<Line>({
            id: In(lineIds),
            orderId: id,
          }),
          select: ['id'],
        });
        if (ownedLines.length !== new Set(lineIds).size) {
          return;
        }
      }
      for (const line of newOrder.lines ?? []) {
        line.orderId = id;
        line.sessionId = getSessionId();
      }
      await this._dbOrderRepository.save(newOrder);
      return await this.findById(id);
    } catch (error: any) {
      console.error('Error updating order: ', error);
      throw new InternalError('Failed to update order');
    }
  }

  async delete(id: number): Promise<OrderResponseDTO | void> {
    try {
      const ownedOrder = await this._dbOrderRepository
        .createQueryBuilder('order')
        .innerJoinAndSelect('order.client', 'client')
        .innerJoinAndSelect('order.state', 'state')
        .innerJoinAndSelect('order.lines', 'line')
        .innerJoinAndSelect('line.product', 'product')
        .innerJoinAndSelect('product.productType', 'productType')
        .where('order.id = :id', { id })
        .andWhere(sessionOwnedScope('order'), {
          sessionId: getSessionId(),
        })
        .getOne();
      if (!ownedOrder) return;
      ownedOrder.lines.forEach(verifyOwnership);
      const order = this._orderMapper.orderToOrderResponseDTO(ownedOrder);
      const result = await this._dbOrderRepository.delete(
        sessionOwnedWhere<Order>({ id }),
      );
      if (result.affected === 0) {
        return;
      }
      return order;
    } catch (error: any) {
      console.error('Error deleting order: ', error);
      throw new InternalError('Could not delete order');
    }
  }
}
