<?php
namespace App\Application\Catalog\Ports;

use App\Domain\Catalog\Product;

interface ProductRepositoryInterface
{
    /** @return Product[] */
    public function findAll(): array;
    public function findBySlug(string $slug): ?Product;
    public function findById(int $id): ?Product;
    public function create(array $data): Product;
    public function decrementStock(int $productId, ?int $variantId, int $quantity): void;
    public function update(int $id, array $data): Product;
    /**
     * Aligne les variantes d'un produit sur la liste fournie : id présent = modification,
     * id absent = création, variante non listée = suppression.
     * @param array<int, array{id?: ?int, label: string, value: string, stock: int}> $variants
     */
    public function syncVariants(int $productId, array $variants): void;
    public function publish(int $id): Product;
    public function unpublish(int $id): Product;
    public function incrementStock(int $productId, ?int $variantId, int $quantity): void;
    public function delete(int $id): void;
}