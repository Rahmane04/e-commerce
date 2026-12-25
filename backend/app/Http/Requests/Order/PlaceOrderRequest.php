<?php
namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class PlaceOrderRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    /** Normalise le téléphone en +221XXXXXXXXX : on ne garde que les chiffres et le +, ce qui élimine aussi les espaces insécables des numéros collés. */
    protected function prepareForValidation(): void
    {
        $raw = preg_replace('/[^\d+]/', '', (string) $this->input('customer_phone'));

        if (preg_match('/^(?:\+221|00221|221)?((?:7\d|33)\d{7})$/', $raw, $m)) {
            $this->merge(['customer_phone' => '+221' . $m[1]]);
        }
    }

    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'max:255'],
            // Mobiles : tout préfixe 7X (la liste exacte des opérateurs n'a pas pu être vérifiée :
            // mieux vaut accepter un numéro douteux, confirmé ensuite sur WhatsApp, que bloquer une cliente).
            // Fixes : 33.
            'customer_phone' => ['required', 'string', 'regex:/^\+221(?:7\d|33)\d{7}$/'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'delivery_address' => ['required', 'string', 'max:500'],
            'delivery_notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'customer_phone.regex' => 'Numéro de téléphone invalide (exemple : 77 123 45 67).',
            'items.max' => 'Une commande ne peut pas dépasser 50 articles différents.',
            'items.*.quantity.max' => 'La quantité maximale par article est de 100.',
            'delivery_address.max' => 'L\'adresse est trop longue (500 caractères maximum).',
            'delivery_notes.max' => 'Les instructions sont trop longues (1000 caractères maximum).',
        ];
    }
}