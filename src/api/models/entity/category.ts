import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { IsNotEmpty } from 'class-validator';
import { Product } from './product';

interface ICategory {
  id: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

@Entity('Category')
@Index('UQ_Category_sessionId_name', ['sessionId', 'name'], {
  unique: true,
  where: '"sessionId" IS NOT NULL',
})
@Index('UQ_Category_name_global', ['name'], {
  unique: true,
  where: '"sessionId" IS NULL',
})
export class Category implements ICategory {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, nullable: false })
  @IsNotEmpty({ message: 'Category name is required' })
  name!: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;

  @Column({ type: 'uuid', nullable: true })
  sessionId?: string;

  // Relación uno-a-muchos con Product
  @OneToMany(() => Product, (product) => product.category, {})
  products!: Product[];
}
