export interface IBaseRepository<TEntity, TResponse> {
  findById(id: number): Promise<TResponse | void>;
  create(entity: TEntity): Promise<TResponse>;
  update(id: number, entity: TEntity): Promise<TResponse | void>;
  delete(id: number): Promise<TResponse | void>;
}

export interface ISearchByNameRepository<TResult, TEntity> {
  searchByName(search: string, page: number, limit: number): Promise<TResult>;
  findByName(name: string): Promise<TEntity | void>;
}
