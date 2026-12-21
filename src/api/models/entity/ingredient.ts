import { IsNotEmpty, Min, Max } from 'class-validator';
import {
  Column,
  Entity,
  Index,
  ManyToOne,
  JoinColumn,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Unit } from './unit';
import { RecipeIngredient } from './recipeIngredient';
import { StockMovement } from './stockMovement';
import { PurchaseItem } from './purchaseItem';

interface IIngredient {
  id: number;
  name: string;
  unitId: number;
  lossFactor: number;
  cost?: number;
  createdAt: Date;
  updatedAt: Date;
}

@Entity('Ingredient')
@Index('UQ_Ingredient_sessionId_name', ['sessionId', 'name'], {
  unique: true,
  where: '"sessionId" IS NOT NULL',
})
@Index('UQ_Ingredient_name_global', ['name'], {
  unique: true,
  where: '"sessionId" IS NULL',
})
export class Ingredient implements IIngredient {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  @IsNotEmpty({ message: 'Name of ingredient is required' })
  name!: string;

  @Column({ type: 'int', nullable: false })
  unitId!: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: false })
  @Min(0, { message: 'Loss factor must be at least 0' })
  @Max(1, { message: 'Loss factor must be at most 1' })
  lossFactor!: number;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    nullable: true,
    default: 0,
  })
  cost?: number;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: {
      from: (value: string) => parseFloat(value),
      to: (value: number) => value,
    },
  })
  stock!: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt!: Date;

  @Column({ type: 'uuid', nullable: true })
  sessionId?: string;

  @ManyToOne(() => Unit, (unit) => unit.ingredients, { nullable: false })
  @JoinColumn({ name: 'unitId' })
  unit!: Unit;

  @OneToMany(
    () => RecipeIngredient,
    (recipeIngredient) => recipeIngredient.ingredient,
    {},
  )
  recipeIngredient!: RecipeIngredient[];

  @OneToMany(
    () => StockMovement,
    (stockMovement) => stockMovement.ingredient,
    {},
  )
  stockMovements!: StockMovement[];

  @OneToMany(() => PurchaseItem, (purchaseItem) => purchaseItem.ingredient, {})
  purchaseItems!: PurchaseItem[];
}
