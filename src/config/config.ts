import dotenv from 'dotenv';

dotenv.config();

interface Config {
  port: number;
  prodUrl: string;
  nodeEnv: string;
  postgres: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };
  dbSynchronization: boolean;
  dbSeed: boolean;
  secretKey: string;
}

const config: Config = {
  port: Number(process.env.PORT) || 9091,
  prodUrl: process.env.PROD_URL || 'Production URL not set',
  nodeEnv: process.env.NODE_ENV ?? 'production',
  secretKey: process.env.SECRET_KEY ?? 'Secret Key not set',
  postgres: {
    host: process.env.POSTGRES_HOST ?? 'localhost',
    port: Number(process.env.POSTGRES_PORT ?? 8080),
    user: process.env.POSTGRES_USER ?? 'postgres',
    password: process.env.POSTGRES_PASSWORD ?? 'postgres',
    database: process.env.POSTGRES_DB ?? 'pipicucu',
  },
  dbSynchronization: !!process.env.DB_SYNCHRONIZATION,
  dbSeed: !!process.env.DB_SEED,
};

export default config;
