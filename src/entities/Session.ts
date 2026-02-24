import { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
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

import { Player } from './Player';

@Table({
  tableName: 'sessions',
  timestamps: true,
  updatedAt: false,
  createdAt: 'startedAt',
})
export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  declare id: CreationOptional<string>;

  @ForeignKey(() => Player)
  @Column({ type: DataType.UUID, allowNull: false })
  declare playerId: string;

  @Column({ type: DataType.DATE })
  declare startedAt: CreationOptional<Date>;

  @Column({ type: DataType.DATE, allowNull: true })
  declare endedAt: CreationOptional<Date | null>;

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata: CreationOptional<Record<string, unknown> | null>;

  @BelongsTo(() => Player)
  declare player?: Player;
}
