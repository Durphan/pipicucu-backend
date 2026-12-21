import { getMetadataArgsStorage } from 'typeorm';
import { Category } from '../../src/api/models/entity/category';
import { Unit } from '../../src/api/models/entity/unit';
import { Ingredient } from '../../src/api/models/entity/ingredient';

// Session-scoped name uniqueness: duplicates are only forbidden within the
// same session; rows from other sessions and global NULL rows must not block.
const sessionScopedEntities = [
  { name: 'Category', target: Category },
  { name: 'Unit', target: Unit },
  { name: 'Ingredient', target: Ingredient },
] as const;

describe('session-scoped name uniqueness metadata', () => {
  const storage = getMetadataArgsStorage();

  describe.each(sessionScopedEntities)('$name', ({ name, target }) => {
    it('does not declare a global unique constraint on name', () => {
      const nameColumn = storage.columns.find(
        (c) => c.target === target && c.propertyName === 'name',
      );

      expect(nameColumn).toBeDefined();
      expect(nameColumn?.options.unique).not.toBe(true);
    });

    it('has a unique index scoped to sessionId', () => {
      const scopedIndex = storage.indices.find(
        (i) =>
          i.target === target &&
          i.unique === true &&
          Array.isArray(i.columns) &&
          i.columns.includes('sessionId') &&
          i.columns.includes('name') &&
          typeof i.where === 'string' &&
          /"sessionId"\s+IS\s+NOT\s+NULL/i.test(i.where),
      );

      expect(scopedIndex).toBeDefined();
    });

    it('has a unique index covering global NULL-session rows', () => {
      const globalIndex = storage.indices.find(
        (i) =>
          i.target === target &&
          i.unique === true &&
          Array.isArray(i.columns) &&
          i.columns.length === 1 &&
          i.columns[0] === 'name' &&
          typeof i.where === 'string' &&
          /"sessionId"\s+IS\s+NULL/i.test(i.where),
      );

      expect(globalIndex).toBeDefined();
    });
  });
});
