<?php
namespace App\Application\Catalog\UseCases\CreateCategory;

use App\Application\Catalog\Ports\CategoryRepositoryInterface;
use App\Domain\Catalog\Category;
use Illuminate\Support\Str;

class CreateCategoryUseCase
{
    public function __construct(private CategoryRepositoryInterface $repository) {}

    public function execute(CreateCategoryCommand $command): Category
    {
        return $this->repository->create([
            'slug' => $this->generateUniqueSlug($command->name),
            'name' => $command->name,
            'description' => $command->description,
            // Sans rang fourni, la nouvelle catégorie se place après ses sœurs (et non en tête avec 0).
            'display_order' => $command->displayOrder > 0 ? $command->displayOrder : $this->nextDisplayOrder($command->parentId),
            'parent_id' => $command->parentId,
        ]);
    }

    private function nextDisplayOrder(?int $parentId): int
    {
        $siblings = array_filter($this->repository->findAll(), fn (Category $c) => $c->parentId === $parentId);
        return max([0, ...array_map(fn (Category $c) => $c->displayOrder, $siblings)]) + 1;
    }

    private function generateUniqueSlug(string $name): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $suffix = 2;

        while ($this->repository->findBySlug($slug) !== null) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }
}