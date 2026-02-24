import { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
import { Column, DataType, Default, Model, PrimaryKey, Table } from 'sequelize-typescript';

@Table({
  tableName: 'player_controls',
  timestamps: true,
})
export class PlayerControl extends Model<
  InferAttributes<PlayerControl>,
  InferCreationAttributes<PlayerControl>
> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  declare id: CreationOptional<string>;

  @Column({ type: DataType.STRING(80), allowNull: false })
  declare action: string;

  @Column({ type: DataType.STRING(50), allowNull: false })
  declare input: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare description: CreationOptional<string | null>;

  @Default(true)
  @Column({ type: DataType.BOOLEAN, allowNull: false })
  declare isDefault: CreationOptional<boolean>;

  @Column({ type: DataType.DATE })
  declare createdAt: CreationOptional<Date>;

  @Column({ type: DataType.DATE })
  declare updatedAt: CreationOptional<Date>;
}
