import { createDevOrderRepository } from "./order-repository.dev";
import type { PublicOrder } from "../types/order.types";

/**
 * Contrat du suivi de commande.
 * L'accès public se fait par jeton de suivi, jamais par identifiant de
 * commande seul, et toujours dans le périmètre du tenant résolu.
 */
export interface OrderRepository {
  create(tenantId: string, order: PublicOrder): Promise<void>;
  findByTrackingToken(tenantId: string, token: string): Promise<PublicOrder | null>;
}

let repository: OrderRepository | null = null;

export function getOrderRepository(): OrderRepository {
  repository ??= createDevOrderRepository();
  return repository;
}
