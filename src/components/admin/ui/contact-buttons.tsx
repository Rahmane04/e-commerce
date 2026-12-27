import { MessageCircle, Phone } from "lucide-react";
import { normalizeSenegalPhone } from "@/domain/customer/phone";
import { cn } from "@/lib/utils";

/** Gros boutons « Appeler » et « WhatsApp » vers une cliente, pensés pour le pouce. */
export function ContactButtons({
  phone,
  whatsappMessage,
  className,
}: {
  phone: string | undefined;
  whatsappMessage: string;
  className?: string;
}) {
  // Les numéros sont normalisés en +221… à la commande ; repli sur les chiffres bruts pour les anciennes données.
  const e164 = normalizeSenegalPhone(phone || "") ?? (phone || "");
  const digits = e164.replace(/\D/g, "");
  if (!digits) return null;

  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <a
        href={`tel:${e164}`}
        className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100"
      >
        <Phone className="h-4 w-4" />
        Appeler
      </a>
      <a
        href={`https://wa.me/${digits}?text=${encodeURIComponent(whatsappMessage)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp
      </a>
    </div>
  );
}
