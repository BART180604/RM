export type CustomerOrigin = "demo" | "local";

export type CustomerAddress = {
  label: string;
  line: string;
  landmark: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  addresses: CustomerAddress[];
  notes: string;
  preferences: string[];
  orderCount: number;
  lastOrderAt: string | null;
  totalSpentCents: number;
  currency: "XOF";
  createdAt: string;
  origin: CustomerOrigin;
};

export type CustomerDraftInput = {
  name: string;
  phone: string;
  email: string;
  city: string;
  addressLine: string;
  landmark: string;
  notes: string;
  preferences: string;
};
