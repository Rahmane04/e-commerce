import type { Order } from "./order";

/** Statistiques du tableau de bord, calculées à partir des vraies commandes. */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Une commande annulée ne compte pas dans le chiffre d'affaires. */
export function countsAsRevenue(order: Order): boolean {
  return order.status !== "annulee";
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export interface DailyRevenue {
  /** Libellé court du jour, ex. « lun. 21 » */
  day: string;
  revenueCents: number;
  orders: number;
}

/** Ventes des `days` derniers jours (aujourd'hui inclus), jour par jour, du plus ancien au plus récent. */
export function dailyRevenue(orders: Order[], days = 7, now = new Date()): DailyRevenue[] {
  const today = startOfDay(now);
  const buckets: (DailyRevenue & { start: number })[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const start = new Date(today.getTime() - i * DAY_MS);
    buckets.push({
      start: start.getTime(),
      day: start.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }),
      revenueCents: 0,
      orders: 0,
    });
  }

  for (const order of orders) {
    if (!countsAsRevenue(order)) continue;
    const t = startOfDay(new Date(order.createdAt)).getTime();
    const bucket = buckets.find((b) => b.start === t);
    if (bucket) {
      bucket.revenueCents += order.totalCents;
      bucket.orders += 1;
    }
  }

  return buckets.map(({ day, revenueCents, orders }) => ({ day, revenueCents, orders }));
}

/**
 * Évolution en % du chiffre d'affaires des 7 derniers jours par rapport aux 7 précédents.
 * `null` quand la semaine précédente est vide : aucune comparaison honnête n'est possible.
 */
export function weekOverWeekTrend(orders: Order[], now = new Date()): number | null {
  const end = startOfDay(now).getTime() + DAY_MS;
  const sum = (from: number, to: number) =>
    orders
      .filter(countsAsRevenue)
      .filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= from && t < to;
      })
      .reduce((s, o) => s + o.totalCents, 0);

  const current = sum(end - 7 * DAY_MS, end);
  const previous = sum(end - 14 * DAY_MS, end - 7 * DAY_MS);
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface CategoryRevenue {
  category: string;
  revenueCents: number;
}

/**
 * Ventes par catégorie, à partir des lignes de commande.
 * `categoryOf` donne le nom de catégorie d'un produit ; un produit supprimé depuis tombe dans « Autres ».
 */
export function revenueByCategory(
  orders: Order[],
  categoryOf: (productId: string) => string | undefined,
): CategoryRevenue[] {
  const totals = new Map<string, number>();
  for (const order of orders) {
    if (!countsAsRevenue(order)) continue;
    for (const item of order.items) {
      const category = categoryOf(item.productId) ?? "Autres";
      totals.set(category, (totals.get(category) ?? 0) + item.priceCents * item.quantity);
    }
  }
  return Array.from(totals, ([category, revenueCents]) => ({ category, revenueCents })).sort(
    (a, b) => b.revenueCents - a.revenueCents,
  );
}
