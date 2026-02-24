import { Sequelize } from 'sequelize-typescript';

import { Enemy } from '../entities/Enemy';
import { Hazard } from '../entities/Hazard';
import { LeaderboardEntry } from '../entities/LeaderboardEntry';
import { Level } from '../entities/Level';
import { Player } from '../entities/Player';
import { PlayerControl } from '../entities/PlayerControl';
import { Session } from '../entities/Session';
import { User } from '../entities/User';
import { env } from './env';

export const sequelize = new Sequelize({
  dialect: 'mysql',
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  models: [User, Player, PlayerControl, Level, Enemy, Hazard, LeaderboardEntry, Session],
  logging: false,
});
