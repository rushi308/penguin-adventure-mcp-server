import {
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';

import { Player } from './Player';

@Table({
  tableName: 'leaderboard_entries',
  timestamps: true,
  updatedAt: false,
  createdAt: 'createdAt',
})
export class LeaderboardEntry extends Model<
  InferAttributes<LeaderboardEntry>,
  InferCreationAttributes<LeaderboardEntry>
> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  declare id: CreationOptional<string>;

  @ForeignKey(() => Player)
  @Column({ type: DataType.UUID, allowNull: false })
  declare playerId: string;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare score: number;

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare timeMs: CreationOptional<number | null>;

  @Column({ type: DataType.DATE })
  declare createdAt: CreationOptional<Date>;

  @BelongsTo(() => Player)
  declare player?: Player;
}
