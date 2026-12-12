export type SignupValues = {
  restaurantName: string;
  email: string;
  password: string;
  confirmation: string;
  consent: boolean;
};

export type SignupErrors = Partial<Record<keyof SignupValues, string>>;

export const minimumSignupPasswordLength = 12;

export function validateSignup(values: SignupValues): SignupErrors {
  const errors: SignupErrors = {};

  if (values.restaurantName.trim().length < 2) {
    errors.restaurantName = "Indiquez le nom de votre restaurant.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Saisissez une adresse e-mail valide.";
  }
  if (values.password.length < minimumSignupPasswordLength) {
    errors.password = `Le mot de passe doit contenir au moins ${minimumSignupPasswordLength} caractères.`;
  }
  if (values.confirmation !== values.password) {
    errors.confirmation = "Les deux mots de passe ne correspondent pas.";
  }
  if (!values.consent) {
    errors.consent = "Acceptez les conditions pour continuer.";
  }

  return errors;
}
