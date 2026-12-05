import type { ComponentType } from "react";
import {
  CalendarIcon,
  CustomersIcon,
  DeliveryIcon,
  FinanceIcon,
  KeyIcon,
  MenuIcon,
  OrdersIcon,
  ProductionIcon,
  ReceiptIcon,
  ReportIcon,
  SettingsIcon,
  StockIcon,
  TableIcon,
  TeamIcon,
} from "@/shared/components/icons";
import type { PublicIconKey } from "../types/public.types";

export const publicIcons: Record<PublicIconKey, ComponentType<{ className?: string }>> = {
  orders: OrdersIcon,
  production: ProductionIcon,
  menu: MenuIcon,
  delivery: DeliveryIcon,
  finance: FinanceIcon,
  customers: CustomersIcon,
  team: TeamIcon,
  report: ReportIcon,
  stock: StockIcon,
  settings: SettingsIcon,
  calendar: CalendarIcon,
  key: KeyIcon,
  table: TableIcon,
  receipt: ReceiptIcon,
};
