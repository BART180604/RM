export type SettingsMode = "INDEPENDANT" | "EQUIPE";

export type ModuleKey =
  | "commandes"
  | "production"
  | "stocks"
  | "livraisons"
  | "clients"
  | "reservations"
  | "rapports";

export type PaymentMethodKey = "especes" | "mobile-money" | "carte" | "cheque";

export type NotificationChannel = "push" | "email" | "sms" | "whatsapp";

export type NotificationEventKey =
  | "nouvelle-commande"
  | "paiement-a-verifier"
  | "reservation"
  | "stock-bas"
  | "cloture-caisse";

export type UserProfile = {
  fullName: string;
  phone: string;
  email: string;
  role: string;
  updatedAt: string;
};

export type OpeningHours = {
  day: string;
  closed: boolean;
  open: string;
  close: string;
};

export type RestaurantSettings = {
  displayName: string;
  legalName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  serviceNote: string;
  openingHours: OpeningHours[];
  updatedAt: string;
};

export type PreferencesSettings = {
  mode: SettingsMode;
  activeModules: ModuleKey[];
  tableService: boolean;
  digitalMenu: boolean;
  updatedAt: string;
};

export type PaymentMethodSettings = {
  method: PaymentMethodKey;
  enabled: boolean;
  providerLabel: string;
  requiresProviderConfirmation: boolean;
};

export type PaymentSettings = {
  methods: PaymentMethodSettings[];
  mobileMoneyProvider: string;
  cardTerminalLabel: string;
  updatedAt: string;
};

export type NotificationSettings = {
  channels: Record<NotificationChannel, boolean>;
  events: Record<NotificationEventKey, NotificationChannel[]>;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt: string;
};

export type Establishment = {
  id: string;
  name: string;
  city: string;
  phone: string;
  isPrimary: boolean;
  active: boolean;
  note: string;
  createdAt: string;
  closedAt: string | null;
  origin: "demo" | "local";
};

export type SettingsState = {
  profile: UserProfile;
  restaurant: RestaurantSettings;
  preferences: PreferencesSettings;
  payments: PaymentSettings;
  notifications: NotificationSettings;
  establishments: Establishment[];
};

export type SettingsSectionKey =
  | "profil"
  | "restaurant"
  | "preferences"
  | "paiements"
  | "notifications"
  | "etablissements"
  | "securite"
  | "journal"
  | "aide"
  | "donnees";

export type ProfileDraft = {
  fullName: string;
  phone: string;
  email: string;
  role: string;
};

export type RestaurantDraft = {
  displayName: string;
  legalName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  serviceNote: string;
  openingHours: OpeningHours[];
};

export type EstablishmentDraft = {
  name: string;
  city: string;
  phone: string;
  note: string;
};

export type SettingsErrors = Partial<Record<string, string>>;

export type SettingsSection = {
  key: SettingsSectionKey;
  code: string;
  title: string;
  description: string;
  href: string;
  state: string;
  tone: "neutral" | "success" | "warning" | "sage";
  order: number;
};
