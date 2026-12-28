export interface IBaseRepository<TEntity, TResponse> {
  findById(id: number): Promise<TResponse | void>;
  create(entity: TEntity): Promise<TResponse>;
  update(id: number, entity: TEntity): Promise<TResponse | void>;
  delete(id: number): Promise<TResponse | void>;
}
