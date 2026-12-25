<?php
namespace App\Application\Catalog\UseCases\UpdateProduct;

use App\Application\Catalog\Ports\ProductRepositoryInterface;
use App\Domain\Catalog\Exceptions\InvalidVariantException;
use App\Domain\Catalog\Exceptions\ProductNotFoundException;
use App\Domain\Catalog\Product;
use App\Domain\Catalog\ProductVariant;
use Illuminate\Support\Facades\DB;

class UpdateProductUseCase
{
    public function __construct(private ProductRepositoryInterface $repository) {}

    public function execute(UpdateProductCommand $command): Product
    {
        // Transaction : champs du produit et variantes changent ensemble, ou pas du tout.
        return DB::transaction(function () use ($command) {
            $product = $this->repository->findById($command->productId)
                ?? throw new ProductNotFoundException();

            $data = array_filter([
                'name' => $command->name,
                'description' => $command->description,
                'category_id' => $command->categoryId,
                'price_cents' => $command->priceCents,
                'compare_at_price_cents' => $command->compareAtPriceCents,
                'stock' => $command->stock,
                'images' => $command->images,
                'featured' => $command->featured,
                'is_new' => $command->isNew,
            ], fn ($v) => $v !== null);

            if ($command->removeCompareAtPrice) {
                $data['compare_at_price_cents'] = null;
            }

            if ($command->variants !== null) {
                $this->assertVariantsBelongTo($product, $command->variants);
                $this->repository->syncVariants($product->id, $command->variants);
            }

            return $this->repository->update($product->id, $data);
        });
    }

    /** Une variante envoyée avec un id doit appartenir à ce produit (pas de modification d'un autre produit). */
    private function assertVariantsBelongTo(Product $product, array $variants): void
    {
        $ownIds = array_map(fn (ProductVariant $v) => $v->id, $product->variants);

        foreach ($variants as $v) {
            if (!empty($v['id']) && !in_array((int) $v['id'], $ownIds, true)) {
                throw new InvalidVariantException("La variante #{$v['id']} n'appartient pas à ce produit.");
            }
        }
    }
}
