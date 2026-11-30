import type { Customer } from "../types/customers.types";

export const customersStorageKey = "restaumanager.customer-records.v1";
export const customersUpdatedEvent = "restaumanager:customer-records-updated";

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const customer = value as Partial<Customer>;
  return (
    typeof customer.id === "string" &&
    typeof customer.name === "string" &&
    typeof customer.phone === "string" &&
    typeof customer.city === "string" &&
    customer.currency === "XOF" &&
    Array.isArray(customer.addresses) &&
    Array.isArray(customer.preferences) &&
    Number.isInteger(customer.totalSpentCents)
  );
}

export function parseCustomers(raw: string | null): Customer[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCustomer) : [];
  } catch {
    return [];
  }
}

export function readCustomers(): Customer[] {
  return parseCustomers(window.localStorage.getItem(customersStorageKey));
}

export function saveCustomer(customer: Customer): Customer[] {
  const customers = [customer, ...readCustomers().filter((item) => item.id !== customer.id)].slice(0, 60);
  window.localStorage.setItem(customersStorageKey, JSON.stringify(customers));
  window.dispatchEvent(new Event(customersUpdatedEvent));
  return customers;
}

export function findCustomer(id: string): Customer | undefined {
  return readCustomers().find((customer) => customer.id === id);
}
