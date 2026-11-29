export type CurrencyCode = "XOF";

export type CatalogOptionChoice = {
  id: string;
  label: string;
  priceDeltaCents: number;
};

export type CatalogOptionGroup = {
  id: string;
  label: string;
  required: boolean;
  minSelections: number;
  maxSelections: number;
  choices: CatalogOptionChoice[];
};

export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  unitPriceCents: number;
  currency: CurrencyCode;
  optionGroups: CatalogOptionGroup[];
};
