export interface IBaseService<TCreate, TUpdate, TResponse> {
  create(dto: TCreate): Promise<TResponse>;
  findById(id: number): Promise<TResponse>;
  update(id: number, dto: TUpdate): Promise<TResponse>;
  delete(id: number): Promise<TResponse | void>;
}
