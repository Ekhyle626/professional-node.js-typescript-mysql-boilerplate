import 'reflect-metadata';
import { config } from './config/env';
import { AppDataSource } from './config/data-source';
import { createApp } from './app';
import { createLogger } from './utils/logger';

const logger = createLogger('Server');

process.on('unhandledRejection', (reason) => {
  console.error('[boot] unhandledRejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[boot] uncaughtException:', err);
});

const startServer = async (): Promise<void> => {
  try {
    console.log('[boot] 1. starting server, connecting DB...');
    await AppDataSource.initialize();
    console.log('[boot] 2. DB initialized');
    logger.info('MySQL database connection established successfully');

    const app = createApp();
    const server = app.listen(config.port, () => {
      console.log('[boot] 3. listening on port', config.port);
      logger.info(
        `Server running in ${config.env} mode on http://localhost:${config.port}/api/v1`
      );
    });

    const shutdown = async (signal: string): Promise<void> => {
      logger.warn(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        if (AppDataSource.isInitialized) {
          await AppDataSource.destroy();
          logger.info('Database connection closed');
        }
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('[boot] startServer error:', error);
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();