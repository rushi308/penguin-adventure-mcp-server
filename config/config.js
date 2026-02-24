require('dotenv').config();

const baseConfig = {
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'penguin_adventure',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
};

module.exports = {
  development: { ...baseConfig },
  test: { ...baseConfig, database: `${baseConfig.database}_test` },
  production: { ...baseConfig },
};
