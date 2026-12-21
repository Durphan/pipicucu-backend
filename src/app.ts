import express, { Request, Response } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/config';

import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { clientRouter } from './api/client/client.router';
import { productRouter } from './api/product/product.router';
import { ingredientRouter } from './api/ingredient/ingredient.router';
import { lineRouter } from './api/line/line.router';
import { orderRouter } from './api/order/order.router';
import { recipeIngredientRouter } from './api/recipeIngredient/recipeIngredient.router';
import { categoryRouter } from './api/category/category.router';
import { purchaseRouter } from './api/purchase/purchase.router';
import { providerRouter } from './api/provider/provider.router';
import { unitRouter } from './api/unit/unit.router';
import { stockMovementRouter } from './api/stockMovement/stockMovement.router';
import { metricsRouter } from './api/metrics/metrics.router';
import { swaggerUi, specs } from './config/swagger';
import { metricsController } from './config/inject';
import { SESSION_COOKIE, sessionMiddleware } from './middlewares/sessionMiddleware';


const app = express();

app.use(cookieParser(config.secretKey));

morgan.token('remote-addr', (req: Request) => {
  const ip = req.ip || req.socket.remoteAddress || '';
  return ip.replace('::ffff:', '');
});

morgan.token('user', (req: Request) => {
  return req.signedCookies?.[SESSION_COOKIE] || 'anonymous';
});

morgan.format('combined', ':remote-addr - :user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"');

app.use(morgan('combined'));


app.use(express.json());

app.use(cors({
  origin: [
    'https://pipicucu-front-end-production.up.railway.app',
    'http://localhost:5173',
  ],
  credentials: true
}));

app.use('/health', (_req: Request, res: Response) => {
  res.sendStatus(200);
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.use('/api', sessionMiddleware());
app.use('/api', recipeIngredientRouter());
app.use('/api', orderRouter());
app.use('/api', clientRouter());
app.use('/api', productRouter());
app.use('/api', ingredientRouter());
app.use('/api', lineRouter());
app.use('/api', categoryRouter());
app.use('/api', purchaseRouter());
app.use('/api', providerRouter());
app.use('/api', unitRouter());
app.use('/api', stockMovementRouter());
app.use('/api', metricsRouter(metricsController));

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
