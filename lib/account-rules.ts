export const usernamePattern = "[A-Za-z0-9._\\-]{1,40}";
export const registrationPasswordPattern = "(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{2,5}";
export const registrationPasswordHelp = "Combina letras y números, sin símbolos, con un máximo de 5 caracteres.";
const usernameRegex = new RegExp("^" + usernamePattern + "$");
const registrationPasswordRegex = new RegExp("^" + registrationPasswordPattern + "$");

export function validUsername(value: string) {
  return usernameRegex.test(value);
}

export function validRegistrationPassword(value: string) {
  return registrationPasswordRegex.exec(value)?.[0] === value;
}

export function nonNegativeInteger(value: string) {
  const numeric = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(numeric) ? numeric : null;
}

export type AccountProfile = {
  name: string;
  surname: string | null;
  username: string | null;
  email: string;
};
