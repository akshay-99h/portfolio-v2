export const CONTACT_LIMITS = { name: 100, email: 254, message: 4000 };

export function isContactEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
