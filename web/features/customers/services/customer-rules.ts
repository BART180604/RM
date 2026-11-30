import { assertXofAmount } from "@/shared/utils/formatPrice";
import type { Customer, CustomerDraftInput } from "../types/customers.types";

export type CustomerErrors = Partial<Record<keyof CustomerDraftInput, string>>;

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length > 8 && digits.startsWith("229") ? digits.slice(3) : digits;
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .trim();
}

export function splitPreferences(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => {
      if (item.length === 0 || seen.has(item)) {
        return false;
      }
      seen.add(item);
      return true;
    })
    .slice(0, 5);
}

export function validateCustomerDraft(
  input: CustomerDraftInput,
  existing: Customer[] = [],
  excludeId?: string,
): CustomerErrors {
  const errors: CustomerErrors = {};
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);
  const email = input.email.trim();

  if (name.length < 2) {
    errors.name = "Indiquez un nom d'au moins deux caractères.";
  }
  if (phone.length < 8) {
    errors.phone = "Indiquez un numéro de téléphone valide.";
  } else if (
    existing.some((customer) => customer.id !== excludeId && normalizePhone(customer.phone) === phone)
  ) {
    errors.phone = "Ce numéro est déjà associé à un client du répertoire.";
  }
  if (email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Vérifiez l'adresse e-mail.";
  }
  if (input.city.trim().length === 0) {
    errors.city = "Indiquez la ville du client.";
  }
  if (input.addressLine.trim().length === 0 && input.landmark.trim().length > 0) {
    errors.addressLine = "Ajoutez une adresse ou retirez le repère.";
  }

  return errors;
}

export function assertValidCustomerDraft(
  input: CustomerDraftInput,
  existing: Customer[] = [],
  excludeId?: string,
): void {
  const errors = validateCustomerDraft(input, existing, excludeId);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }
}

export function customerInitials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter((part) => part.length > 0 && part.toLocaleLowerCase("fr-FR") !== "exemple");
  const letters = parts.slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "");
  return letters.join("") || "CL";
}

export function formatPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 8) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`;
  }
  return phone.trim();
}

export function createCustomer(
  input: CustomerDraftInput,
  { id, createdAt, existing = [] }: { id: string; createdAt: string; existing?: Customer[] },
): Customer {
  assertValidCustomerDraft(input, existing);
  return {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    city: input.city.trim(),
    addresses:
      input.addressLine.trim().length > 0
        ? [
            {
              label: "Adresse principale",
              line: input.addressLine.trim(),
              landmark: input.landmark.trim(),
            },
          ]
        : [],
    notes: input.notes.trim(),
    preferences: splitPreferences(input.preferences),
    orderCount: 0,
    lastOrderAt: null,
    totalSpentCents: 0,
    currency: "XOF",
    createdAt,
    origin: "local",
  };
}

export function updateCustomer(
  customer: Customer,
  input: CustomerDraftInput,
  existing: Customer[] = [],
): Customer {
  assertValidCustomerDraft(input, existing, customer.id);
  assertXofAmount(customer.totalSpentCents, customer.currency);
  return {
    ...customer,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    city: input.city.trim(),
    addresses:
      input.addressLine.trim().length > 0
        ? [
            {
              label: "Adresse principale",
              line: input.addressLine.trim(),
              landmark: input.landmark.trim(),
            },
          ]
        : [],
    notes: input.notes.trim(),
    preferences: splitPreferences(input.preferences),
  };
}

export function searchCustomers(customers: Customer[], query: string): Customer[] {
  const needle = normalizeSearch(query);
  if (needle.length === 0) {
    return customers;
  }
  return customers.filter((customer) =>
    [customer.name, customer.phone, customer.city, ...customer.preferences].some((value) =>
      normalizeSearch(value).includes(needle),
    ),
  );
}

export function sortCustomers(customers: Customer[]): Customer[] {
  return [...customers].sort((left, right) => {
    const leftDate = left.lastOrderAt ?? left.createdAt;
    const rightDate = right.lastOrderAt ?? right.createdAt;
    if (leftDate !== rightDate) {
      return rightDate.localeCompare(leftDate);
    }
    return left.name.localeCompare(right.name, "fr-FR");
  });
}
