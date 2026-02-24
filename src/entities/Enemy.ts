import { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
import { Column, DataType, Default, Model, PrimaryKey, Table } from 'sequelize-typescript';

@Table({
  tableName: 'enemies',
  timestamps: true,
})
export class Enemy extends Model<InferAttributes<Enemy>, InferCreationAttributes<Enemy>> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  declare id: CreationOptional<string>;

  @Column({ type: DataType.STRING(120), allowNull: false })
  declare name: string;

  @Column({ type: DataType.STRING(80), allowNull: false })
  declare type: string;

  @Default(0)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare damage: CreationOptional<number>;

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare health: CreationOptional<number | null>;

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare speed: CreationOptional<number | null>;

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata: CreationOptional<Record<string, unknown> | null>;

  @Column({ type: DataType.DATE })
  declare createdAt: CreationOptional<Date>;

  @Column({ type: DataType.DATE })
  declare updatedAt: CreationOptional<Date>;
}
