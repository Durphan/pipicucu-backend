import { ValidationError } from '../../errors/appError';

type FindByNameRepository = {
  findByName(name: string): Promise<{ id: number } | void | undefined>;
};

export const IsDuplicated = async (
  name: string,
  repository: FindByNameRepository,
  excludeId?: number,
): Promise<boolean> => {
  const result = await repository.findByName(name);
  return !!result && result.id !== excludeId;
};

export const VerifyDuplicate = async (
  name: string,
  repository: FindByNameRepository,
  excludeId?: number,
): Promise<void> => {
  const isDuplicated = await IsDuplicated(name, repository, excludeId);
  if (isDuplicated) {
    throw new ValidationError(`Duplicate entry found for name: ${name}`);
  }
};
