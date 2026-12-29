import { ISearchByNameRepository } from "../common/repository";

export const IsDuplicated = async (name: string, repository: ISearchByNameRepository<object, object>) => {
    const result = await repository.findByName(name);
    return !!result;
}

export const VerifyDuplicate = async (name: string, repository: ISearchByNameRepository<object, object>) => {
    const isDuplicated = await IsDuplicated(name, repository);
    if (isDuplicated) {
        throw new Error(`Duplicate entry found for name: ${name}`);
    }
}