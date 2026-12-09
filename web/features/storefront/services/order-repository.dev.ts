/**
 * ADAPTATEUR DE DÉVELOPPEMENT (en mémoire).
 * Les commandes de l'aperçu disparaissent au redémarrage du serveur.
 * Ce n'est pas une source de vérité : l'adaptateur API/PostgreSQL prendra
 * le relais quand la tranche verticale sera débloquée (DEC-06).
 */
import type { PublicOrder } from "../types/order.types";
import type { OrderRepository } from "./order-repository";

export function createDevOrderRepository(): OrderRepository {
  const ordersByTenant = new Map<string, PublicOrder[]>();

  return {
    async create(tenantId, order) {
      const orders = ordersByTenant.get(tenantId) ?? [];
      ordersByTenant.set(tenantId, [...orders, order]);
    },
    async findByTrackingToken(tenantId, token) {
      const orders = ordersByTenant.get(tenantId) ?? [];
      return orders.find((order) => order.trackingToken === token) ?? null;
    },
  };
}
