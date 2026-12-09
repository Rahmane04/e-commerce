<?php
namespace App\Domain\Catalog\Exceptions;

/** Une variante déjà commandée ne peut pas être supprimée (l'historique des commandes y fait référence). */
class VariantHasOrdersException extends \DomainException
{
    public function __construct(string $label, string $value)
    {
        parent::__construct("Impossible de supprimer « {$label} {$value} » : cette variante figure dans des commandes. Mettez plutôt son stock à 0.");
    }

    public function render()
    {
        return response()->json(['message' => $this->getMessage()], 409);
    }
}
