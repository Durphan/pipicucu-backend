import { ProductService } from '../../src/api/product/product.service.impl';
import {
  mockProductRequestDTO,
  mockProductResponseDTO,
} from '../fixtures/product.fixture';

const mockProductRepository = {
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  searchByName: jest.fn(),
  findByName: jest.fn(),
  getByCategoryId: jest.fn(),
};

const mockProductMapper = {
  requestDTOToEntity: jest.fn(),
};

jest.mock('../../src/api/product/product.repository', () => ({
  ProductRepository: jest.fn().mockImplementation(() => mockProductRepository),
}));

jest.mock('../../src/api/models/mappers/productMapper', () => ({
  ProductMapper: jest.fn().mockImplementation(() => mockProductMapper),
}));

describe('ProductService', () => {
  let productService: ProductService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockProductRepository.findByName.mockResolvedValue(undefined);
    productService = new ProductService(
      mockProductRepository as any,
      mockProductMapper as any,
    );
  });

  describe('create', () => {
    it('should create a product successfully', async () => {
      const mockEntity = { id: 1, ...mockProductRequestDTO };
      mockProductMapper.requestDTOToEntity.mockResolvedValue(mockEntity);
      mockProductRepository.create.mockResolvedValue(mockProductResponseDTO);

      const result = await productService.create(mockProductRequestDTO);

      expect(mockProductMapper.requestDTOToEntity).toHaveBeenCalledWith(
        mockProductRequestDTO,
      );
      expect(mockProductRepository.create).toHaveBeenCalledWith(mockEntity);
      expect(result).toEqual(mockProductResponseDTO);
    });

    it('should wrap unexpected creation failure with a static message', async () => {
      const error = new Error(`Database error`);
      mockProductMapper.requestDTOToEntity.mockResolvedValue({});
      mockProductRepository.create.mockRejectedValue(error);

      await expect(
        productService.create(mockProductRequestDTO),
      ).rejects.toThrow('Failed to create product');
    });

    it('should reject a duplicate name', async () => {
      mockProductRepository.findByName.mockResolvedValue({ id: 4 });

      await expect(
        productService.create(mockProductRequestDTO),
      ).rejects.toThrow('Duplicate entry found for name: Pizza Margherita');
      expect(mockProductRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should reject a name already used by another product', async () => {
      mockProductRepository.findByName.mockResolvedValue({ id: 4 });

      await expect(
        productService.update(1, mockProductRequestDTO),
      ).rejects.toThrow('Duplicate entry found for name: Pizza Margherita');
      expect(mockProductRepository.update).not.toHaveBeenCalled();
    });

    it('should keep the product own name on update', async () => {
      mockProductRepository.findByName.mockResolvedValue({ id: 1 });
      mockProductMapper.requestDTOToEntity.mockResolvedValue({
        id: 1,
        ...mockProductRequestDTO,
      });
      mockProductRepository.update.mockResolvedValue(mockProductResponseDTO);

      const result = await productService.update(1, mockProductRequestDTO);

      expect(result).toEqual(mockProductResponseDTO);
    });
  });

  describe('findById', () => {
    it('should throw NotFoundError keeping the repository message', async () => {
      mockProductRepository.findById.mockResolvedValue(undefined);

      await expect(productService.findById(999)).rejects.toThrow(
        'findById :: Product id 999 not found',
      );
    });
  });

  // Add more test cases for other methods
});
