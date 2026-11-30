export { CustomerDetail } from "./components/customer-detail";
export { CustomerEdit } from "./components/customer-edit";
export { CustomerForm } from "./components/customer-form";
export { CustomersOverview } from "./components/customers-overview";
export { useLocalCustomers } from "./hooks/use-local-customers";
export {
  createCustomer,
  customerInitials,
  formatPhone,
  searchCustomers,
  splitPreferences,
  updateCustomer,
  validateCustomerDraft,
} from "./services/customer-rules";
export { demoCustomers } from "./services/demo-customers";
export { findCustomer, readCustomers, saveCustomer } from "./services/local-customers";
export type {
  Customer,
  CustomerAddress,
  CustomerDraftInput,
  CustomerOrigin,
} from "./types/customers.types";
