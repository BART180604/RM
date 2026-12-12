/**
 * ADAPTATEUR DE DÉVELOPPEMENT (en mémoire).
 * Les commandes de l'aperçu disparaissent au redémarrage du serveur.
 * Ce n'est pas une source de vérité : l'adaptateur API/PostgreSQL prendra
 * le relais quand la tranche verticale sera débloquée (DEC-06).
 */
import type { PublicOrder } from "../types/order.types";
import type { OrderRepository } from "./order-repository";
import { transitionOrder } from "./order-rules";

export function createDevOrderRepository(
  seeds: readonly { tenantId: string; order: PublicOrder }[] = [],
): OrderRepository {
  const ordersByTenant = new Map<string, PublicOrder[]>();
  for (const seed of seeds) {
    ordersByTenant.set(seed.tenantId, [
      ...(ordersByTenant.get(seed.tenantId) ?? []),
      seed.order,
    ]);
  }

  return {
    async create(tenantId, order) {
      const orders = ordersByTenant.get(tenantId) ?? [];
      // Une répétition de requête ne crée pas une seconde commande.
      const existing = orders.find(
        (candidate) => candidate.idempotencyKey === order.idempotencyKey,
      );
      if (existing) {
        return existing;
      }
      ordersByTenant.set(tenantId, [...orders, order]);
      return order;
    },
    async findByTrackingToken(tenantId, token) {
      const orders = ordersByTenant.get(tenantId) ?? [];
      return orders.find((order) => order.trackingToken === token) ?? null;
    },
    async list(tenantId) {
      return [...(ordersByTenant.get(tenantId) ?? [])];
    },
    async updateStatus(tenantId, reference, to, input) {
      const orders = ordersByTenant.get(tenantId) ?? [];
      const index = orders.findIndex((order) => order.reference === reference);
      if (index < 0) {
        throw new Error("Commande introuvable pour ce restaurant");
      }
      const updated = transitionOrder(orders[index], to, input);
      ordersByTenant.set(
        tenantId,
        orders.map((order, position) => (position === index ? updated : order)),
      );
      return updated;
    },
  };
}
