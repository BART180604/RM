import { createDevOrderRepository } from "./order-repository.dev";
import { devOrderSeeds, devOrderSeedTenantId } from "./dev-order-seeds";
import type { PublicOrder } from "../types/order.types";

/**
 * Contrat du suivi de commande.
 * L'accès public se fait par jeton de suivi, jamais par identifiant de
 * commande seul, et toujours dans le périmètre du tenant résolu.
 */
export interface OrderRepository {
  create(tenantId: string, order: PublicOrder): Promise<PublicOrder>;
  findByTrackingToken(tenantId: string, token: string): Promise<PublicOrder | null>;
  list(tenantId: string): Promise<PublicOrder[]>;
  updateStatus(
    tenantId: string,
    reference: string,
    to: PublicOrder["status"],
    input: { actor: string; reason?: string },
  ): Promise<PublicOrder>;
}

let repository: OrderRepository | null = null;

export function getOrderRepository(): OrderRepository {
  repository ??= createDevOrderRepository(
    devOrderSeeds.map((order) => ({ tenantId: devOrderSeedTenantId, order })),
  );
  return repository;
}
