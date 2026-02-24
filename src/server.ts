import { app } from './app';
import { sequelize } from './config/data-source';
import { env } from './config/env';

const start = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    if (env.nodeEnv === 'development') {
      await sequelize.sync();
    }
    app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`API running on port ${env.port}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server', error);
    process.exit(1);
  }
};

void start();
