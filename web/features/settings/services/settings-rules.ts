import type {
  Establishment,
  EstablishmentDraft,
  ModuleKey,
  NotificationChannel,
  NotificationEventKey,
  NotificationSettings,
  OpeningHours,
  PaymentMethodKey,
  PaymentSettings,
  PreferencesSettings,
  ProfileDraft,
  RestaurantDraft,
  SettingsErrors,
  SettingsSection,
  SettingsState,
  UserProfile,
} from "../types/settings.types";

export const settingsTimeZone = "Africa/Porto-Novo";
export const maxModules = 7;

export const weekdayLabels = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

export const moduleLabels: Record<ModuleKey, string> = {
  commandes: "Commandes",
  production: "Production",
  stocks: "Stocks",
  livraisons: "Livraisons",
  clients: "Clients",
  reservations: "Réservations et salle",
  rapports: "Rapports",
};

export const modeLabels: Record<PreferencesSettings["mode"], string> = {
  INDEPENDANT: "Indépendant",
  EQUIPE: "Équipe",
};

export const paymentMethodLabels: Record<PaymentMethodKey, string> = {
  especes: "Espèces",
  "mobile-money": "Mobile money",
  carte: "Carte bancaire",
  cheque: "Chèque",
};

export const notificationChannelLabels: Record<NotificationChannel, string> = {
  push: "Notification dans l'application",
  email: "E-mail",
  sms: "SMS",
  whatsapp: "WhatsApp",
};

export const notificationEventLabels: Record<NotificationEventKey, string> = {
  "nouvelle-commande": "Nouvelle commande",
  "paiement-a-verifier": "Paiement à vérifier",
  reservation: "Nouvelle réservation",
  "stock-bas": "Stock sous le seuil",
  "cloture-caisse": "Clôture de caisse avec écart",
};

export const notificationEvents = Object.keys(
  notificationEventLabels,
) as NotificationEventKey[];
export const notificationChannels = Object.keys(
  notificationChannelLabels,
) as NotificationChannel[];

export type DemoSettingsSession = {
  id: string;
  device: string;
  location: string;
  lastSeenAt: string;
  current: boolean;
  mode: "local" | "demo";
};

export function demoSessions(now: Date = new Date()): DemoSettingsSession[] {
  const at = (minutesAgo: number) =>
    new Date(now.getTime() - minutesAgo * 60_000).toISOString();
  return [
    {
      id: "SESSION-DEMO-COURANTE",
      device: "Cet appareil",
      location: "Cotonou, Bénin",
      lastSeenAt: at(1),
      current: true,
      mode: "local",
    },
    {
      id: "SESSION-DEMO-MOBILE",
      device: "Téléphone Android",
      location: "Porto-Novo, Bénin",
      lastSeenAt: at(320),
      current: false,
      mode: "demo",
    },
    {
      id: "SESSION-DEMO-BUREAU",
      device: "Ordinateur de caisse",
      location: "Cotonou, Bénin",
      lastSeenAt: at(2_880),
      current: false,
      mode: "demo",
    },
  ];
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length > 8 && digits.startsWith("229") ? digits.slice(3) : digits;
}

export function phoneError(value: string, required = true): string | null {
  const digits = normalizePhone(value);
  if (!digits) {
    return required ? "Indiquez un numéro joignable." : null;
  }
  if (digits.length < 8 || digits.length > 15) {
    return "Indiquez un numéro de 8 à 15 chiffres.";
  }
  return null;
}

export function emailError(value: string, required = false): string | null {
  const email = value.trim();
  if (!email) {
    return required ? "Indiquez une adresse e-mail." : null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Cette adresse e-mail n'est pas lisible.";
  }
  return null;
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value);
  if (digits.length === 8) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  }
  return value.trim();
}

export function roleLabel(profile: UserProfile): string {
  return profile.role.trim() || "Rôle non précisé";
}

export function activeModuleCount(preferences: PreferencesSettings): number {
  return new Set(preferences.activeModules).size;
}

export function toggleModule(
  preferences: PreferencesSettings,
  module: ModuleKey,
): PreferencesSettings {
  const active = new Set(preferences.activeModules);
  if (active.has(module)) {
    active.delete(module);
  } else {
    active.add(module);
  }
  return {
    ...preferences,
    activeModules: [...active],
    tableService: module === "reservations" && !active.has("reservations")
      ? false
      : preferences.tableService,
    updatedAt: new Date().toISOString(),
  };
}

export function validateProfileDraft(draft: ProfileDraft): SettingsErrors {
  const errors: SettingsErrors = {};
  if (draft.fullName.trim().length < 2) {
    errors.fullName = "Indiquez un nom d'au moins deux caractères.";
  }
  const phone = phoneError(draft.phone);
  if (phone) {
    errors.phone = phone;
  }
  const email = emailError(draft.email, true);
  if (email) {
    errors.email = email;
  }
  if (draft.role.trim().length < 2) {
    errors.role = "Précisez le rôle affiché pour cette personne.";
  }
  return errors;
}

export function validateOpeningHours(hours: OpeningHours[]): SettingsErrors {
  const errors: SettingsErrors = {};
  if (hours.length !== 7) {
    errors.openingHours = "Chaque jour de la semaine doit avoir une ligne, même fermée.";
    return errors;
  }
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  for (const day of hours) {
    if (day.closed) {
      continue;
    }
    if (!timePattern.test(day.open) || !timePattern.test(day.close)) {
      errors.openingHours = `Horaires invalides pour ${day.day}.`;
      return errors;
    }
    if (day.open >= day.close) {
      errors.openingHours = `Pour ${day.day}, l'ouverture doit précéder la fermeture.`;
      return errors;
    }
  }
  return errors;
}

export function validateRestaurantDraft(draft: RestaurantDraft): SettingsErrors {
  const errors: SettingsErrors = {};
  if (draft.displayName.trim().length < 2) {
    errors.displayName = "Indiquez le nom affiché du restaurant.";
  }
  const phone = phoneError(draft.phone);
  if (phone) {
    errors.phone = phone;
  }
  const email = emailError(draft.email);
  if (email) {
    errors.email = email;
  }
  if (draft.city.trim().length < 2) {
    errors.city = "Indiquez la ville du service.";
  }
  if (draft.address.trim().length < 3) {
    errors.address = "Indiquez une adresse lisible pour la livraison et les clients.";
  }
  return { ...errors, ...validateOpeningHours(draft.openingHours) };
}

export function validateEstablishmentDraft(
  draft: EstablishmentDraft,
  existing: readonly Establishment[],
): SettingsErrors {
  const errors: SettingsErrors = {};
  const name = draft.name.trim();
  if (name.length < 2) {
    errors.name = "Indiquez un nom d'établissement.";
  }
  if (existing.some((item) => item.name.toLocaleLowerCase("fr-FR") === name.toLocaleLowerCase("fr-FR"))) {
    errors.name = "Un établissement porte déjà ce nom.";
  }
  if (draft.city.trim().length < 2) {
    errors.city = "Indiquez la ville.";
  }
  const phone = phoneError(draft.phone);
  if (phone) {
    errors.phone = phone;
  }
  return errors;
}

export function validatePaymentSettings(settings: PaymentSettings): SettingsErrors {
  const errors: SettingsErrors = {};
  const enabled = settings.methods.filter((method) => method.enabled);
  if (enabled.length === 0) {
    errors.methods = "Laissez au moins un moyen de paiement activé.";
  }
  const mobile = settings.methods.find((method) => method.method === "mobile-money");
  if (mobile?.enabled && settings.mobileMoneyProvider.trim().length < 2) {
    errors.mobileMoneyProvider = "Nommez le prestataire mobile money utilisé, sans clé secrète.";
  }
  return errors;
}

export function validateNotificationSettings(settings: NotificationSettings): SettingsErrors {
  const errors: SettingsErrors = {};
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!timePattern.test(settings.quietHoursStart) || !timePattern.test(settings.quietHoursEnd)) {
    errors.quietHours = "Indiquez des heures valides pour le silence.";
  } else if (settings.quietHoursStart === settings.quietHoursEnd) {
    errors.quietHours = "Le début et la fin du silence ne peuvent pas être identiques.";
  }
  if (notificationEvents.some((event) => settings.events[event].length > 0) === false) {
    errors.events = "Choisissez au moins un événement à signaler, ou laissez tout désactivé en connaissance de cause.";
  }
  return errors;
}

export function hasErrors(errors: SettingsErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function upsertEstablishment(
  establishments: readonly Establishment[],
  establishment: Establishment,
): Establishment[] {
  const next = establishment.isPrimary
    ? establishments.map((item) => ({ ...item, isPrimary: false }))
    : [...establishments];
  const index = next.findIndex((item) => item.id === establishment.id);
  if (index >= 0) {
    next[index] = establishment;
  } else {
    next.push(establishment);
  }
  if (!next.some((item) => item.isPrimary && item.active)) {
    const firstActive = next.find((item) => item.active);
    if (firstActive) {
      firstActive.isPrimary = true;
    }
  }
  return next;
}

export function deactivateEstablishment(
  establishments: readonly Establishment[],
  id: string,
  now: Date,
): Establishment[] {
  const target = establishments.find((item) => item.id === id);
  if (!target) {
    throw new Error("Cet établissement n'existe pas.");
  }
  if (!target.active) {
    return [...establishments];
  }
  const active = establishments.filter((item) => item.active);
  if (active.length <= 1) {
    throw new Error("Le dernier établissement actif ne peut pas être fermé. Créez-en un autre d'abord.");
  }
  const next = establishments.map((item) =>
    item.id === id
      ? { ...item, active: false, isPrimary: false, closedAt: now.toISOString() }
      : { ...item },
  );
  if (target.isPrimary) {
    const replacement = next.find((item) => item.active);
    if (replacement) {
      replacement.isPrimary = true;
    }
  }
  return next;
}

export function formatOpeningHours(hours: OpeningHours[]): string {
  if (hours.length === 0) {
    return "Horaires non renseignés";
  }
  const open = hours.filter((day) => !day.closed);
  if (open.length === 0) {
    return "Fermé tous les jours";
  }
  const first = open[0];
  const last = open[open.length - 1];
  if (open.length === hours.length && first.open === last.open && first.close === last.close) {
    return `Tous les jours · ${first.open}–${first.close}`;
  }
  return `${open.length} jour${open.length > 1 ? "s" : ""} d'ouverture · ${first.open}–${first.close}`;
}

export function isQuietHour(settings: NotificationSettings, at: Date): boolean {
  if (settings.quietHoursStart === settings.quietHoursEnd) {
    return false;
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: settingsTimeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(at);
  if (settings.quietHoursStart < settings.quietHoursEnd) {
    return parts >= settings.quietHoursStart && parts < settings.quietHoursEnd;
  }
  return parts >= settings.quietHoursStart || parts < settings.quietHoursEnd;
}

export function settingsSections(state: SettingsState): SettingsSection[] {
  const enabledPayments = state.payments.methods.filter((method) => method.enabled);
  const activeEstablishments = state.establishments.filter((item) => item.active);
  const notificationsChannels = notificationChannels.filter(
    (channel) => state.notifications.channels[channel],
  );
  const profileComplete =
    state.profile.fullName.trim().length >= 2 &&
    state.profile.email.trim().length > 0 &&
    state.profile.phone.trim().length > 0;

  return [
    {
      key: "profil",
      title: "Profil utilisateur",
      description: "Nom, contact et rôle affiché. Le mot de passe n'est pas géré dans cette rubrique.",
      href: "/parametres/profil",
      state: profileComplete ? "Contact renseigné" : "À compléter",
      tone: profileComplete ? "success" : "warning",
      order: 1,
    },
    {
      key: "restaurant",
      title: "Paramètres du restaurant",
      description: "Identité, coordonnées et horaires affichés sur les documents et l'espace public.",
      href: "/parametres/restaurant",
      state: `${state.restaurant.city || "Ville à préciser"} · ${formatOpeningHours(state.restaurant.openingHours)}`,
      tone: state.restaurant.displayName && state.restaurant.address ? "success" : "warning",
      order: 2,
    },
    {
      key: "site",
      title: "Site du restaurant",
      description: "Identité publique, hero, thème et sections du site client.",
      href: "/parametres/site",
      state: "Configuration locale · brouillon et publication",
      tone: "neutral",
      order: 11,
    },
    {
      key: "preferences",
      title: "Préférences opérationnelles",
      description: "Mode indépendant ou équipe, canaux de vente et modules réellement utilisés.",
      href: "/parametres/preferences",
      state: `${modeLabels[state.preferences.mode]} · ${activeModuleCount(state.preferences)} modules`,
      tone: "sage",
      order: 3,
    },
    {
      key: "paiements",
      title: "Moyens de paiement",
      description: "Moyens acceptés et niveau d'intégration. Aucune clé de prestataire n'est stockée ici.",
      href: "/parametres/paiements",
      state: `${enabledPayments.length} moyen${enabledPayments.length > 1 ? "s" : ""} · confirmation prestataire requise`,
      tone:
        enabledPayments.length > 0 && state.payments.mobileMoneyProvider.trim()
          ? "success"
          : "warning",
      order: 4,
    },
    {
      key: "notifications",
      title: "Notifications",
      description: "Choisir ce qui mérite une alerte et sur quel canal, selon les capacités réelles.",
      href: "/parametres/notifications",
      state: `${notificationsChannels.length} canal${notificationsChannels.length > 1 ? "aux" : ""} · ${notificationEvents.filter((event) => state.notifications.events[event].length > 0).length} événements`,
      tone: notificationsChannels.length > 0 ? "success" : "warning",
      order: 5,
    },
    {
      key: "etablissements",
      title: "Établissements",
      description: "Points de vente du même restaurant. Une fermeture conserve l'historique.",
      href: "/parametres/etablissements",
      state: `${activeEstablishments.length} actif${activeEstablishments.length > 1 ? "s" : ""} · aucun identifiant éditable`,
      tone: "neutral",
      order: 6,
    },
    {
      key: "securite",
      title: "Sécurité et sessions",
      description: "Sessions connues, déconnexion et double vérification des accès.",
      href: "/parametres/securite",
      state: "Déconnexion à distance indisponible",
      tone: "warning",
      order: 7,
    },
    {
      key: "journal",
      title: "Journal d'activité",
      description: "Actions sensibles déjà enregistrées sur cet appareil, avec auteur et motif.",
      href: "/parametres/journal",
      state: "Actions locales et exemples fictifs",
      tone: "neutral",
      order: 8,
    },
    {
      key: "aide",
      title: "Aide et support",
      description: "Questions fréquentes, contact et diagnostic de cet appareil.",
      href: "/parametres/aide",
      state: "FAQ · état de l'appareil",
      tone: "sage",
      order: 9,
    },
    {
      key: "donnees",
      title: "Données personnelles",
      description: "Ce qui est conservé sur cet appareil, export lisible et effacement complet.",
      href: "/parametres/donnees",
      state: "Export · effacement",
      tone: "sage",
      order: 10,
    },
  ];
}
