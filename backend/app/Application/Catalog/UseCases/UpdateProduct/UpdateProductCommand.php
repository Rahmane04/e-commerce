<?php
namespace App\Application\Catalog\UseCases\UpdateProduct;

final class UpdateProductCommand
{
    /**
     * Un champ à null signifie « ne pas modifier ».
     * removeCompareAtPrice distingue « retirer le prix barré » de « ne pas y toucher ».
     * variants à null = variantes inchangées ; tableau (même vide) = nouvelle liste complète.
     */
    public function __construct(
        public readonly int $productId,
        public readonly ?string $name = null,
        public readonly ?string $description = null,
        public readonly ?int $categoryId = null,
        public readonly ?int $priceCents = null,
        public readonly ?int $compareAtPriceCents = null,
        public readonly ?int $stock = null,
        public readonly ?array $images = null,
        public readonly ?bool $featured = null,
        public readonly ?bool $isNew = null,
        public readonly bool $removeCompareAtPrice = false,
        public readonly ?array $variants = null,
    ) {}
}
