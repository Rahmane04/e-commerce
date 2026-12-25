<?php
namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string', 'max:5000'],
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'price_cents' => ['sometimes', 'integer', 'min:0'],
            'compare_at_price_cents' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'images' => ['sometimes', 'array', 'max:10'],
            'images.*' => ['string', 'url', 'max:2048'],
            'featured' => ['sometimes', 'boolean'],
            'is_new' => ['sometimes', 'boolean'],
            // La liste complète des variantes : celles qui manquent seront supprimées.
            'variants' => ['sometimes', 'array'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.label' => ['required', 'string'],
            'variants.*.value' => ['required', 'string'],
            'variants.*.stock' => ['required', 'integer', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'variants.*.label.required' => 'Chaque variante doit avoir un type (ex : Taille).',
            'variants.*.value.required' => 'Chaque variante doit avoir une valeur (ex : M).',
            'variants.*.stock.required' => 'Chaque variante doit avoir un stock.',
            'variants.*.stock.min' => 'Le stock d\'une variante ne peut pas être négatif.',
        ];
    }
}
