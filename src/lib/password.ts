export const PASSWORD_REQUIREMENTS = "Mínimo 8 caracteres, una mayúscula y un número.";

export const isStrongPassword = (password: string) => /^(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
