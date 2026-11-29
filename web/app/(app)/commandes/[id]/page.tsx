import { OrderDetail } from "@/features/orders/components/order-detail";

export const metadata = {
  title: "Détail de commande",
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
