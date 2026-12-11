import { errorHandler, notFoundHandler } from '../../src/middlewares/errorHandler';
import {
  InternalError,
  NotFoundError,
  ValidationError,
} from '../../src/errors/appError';

const mockReq = (over: Record<string, unknown> = {}) =>
  ({ method: 'GET', originalUrl: '/api/test', ...over }) as any;

const mockRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('errorHandler', () => {
  it('responde con el status que corresponde a cada tipo de error', () => {
    const cases: Array<[Error, number, string]> = [
      [new ValidationError('Invalid ingredient ID'), 400, 'Invalid ingredient ID'],
      [new NotFoundError('Unit with id 1 not found'), 404, 'Unit with id 1 not found'],
      [new InternalError('Failed to create unit'), 500, 'Failed to create unit'],
    ];

    for (const [error, status, message] of cases) {
      const res = mockRes();
      const next = jest.fn();

      errorHandler(error, mockReq(), res, next);

      expect(res.status).toHaveBeenCalledWith(status);
      expect(res.json).toHaveBeenCalledWith({
        error: { message, status },
      });
      expect(next).not.toHaveBeenCalled();
    }
  });

  it('usa el mensaje del mapa cuando el error viene sin mensaje', () => {
    const res = mockRes();
    const next = jest.fn();

    errorHandler(new NotFoundError(''), mockReq(), res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Not Found', status: 404 },
    });
  });

  it('no filtra mensajes internos de errores sin status', () => {
    const res = mockRes();
    const next = jest.fn();

    errorHandler(
      new Error('select * from users — syntax error') as any,
      mockReq(),
      res,
      next,
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Internal Server Error', status: 500 },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('respeta el status de los errores que traen uno propio', () => {
    const res = mockRes();
    const next = jest.fn();
    const external = Object.assign(new Error('Payload too large'), {
      status: 413,
    });

    errorHandler(external, mockReq(), res, next);

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Payload too large', status: 413 },
    });
  });
});

describe('notFoundHandler', () => {
  it('devuelve 404 en JSON para rutas desconocidas', () => {
    const res = mockRes();

    notFoundHandler(mockReq({ method: 'POST', originalUrl: '/api/nada' }), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: { message: 'Route not found', status: 404 },
    });
  });
});
