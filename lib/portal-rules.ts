export const plans = {
  esencial: { name: "Esencial", base: 17990 },
  plus: { name: "Plus", base: 27990 },
  familiar: { name: "Familiar", base: 35990 },
};

export type PlanId = keyof typeof plans;
export const subjects = ["Planes y coberturas", "Cotización", "Soporte del portal", "Otro"];
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function quote(age: number, dependents: number, plan: PlanId) {
  if (!Number.isInteger(age) || age < 18 || age > 70 || !Number.isInteger(dependents) ||
      dependents < 0 || dependents > 4 || !Object.hasOwn(plans, plan)) return null;
  const ageCharge = age >= 60 ? 12000 : age > 40 ? 6500 : 0;
  const base = plans[plan].base;
  const familyCharge = dependents * 8500;
  const total = base + ageCharge + familyCharge;
  const promotion = plan === "familiar" && dependents > 0 ? Math.round(total * 0.10) : 0;
  return { base, ageCharge, familyCharge, total, promotion, firstMonth: total - promotion };
}
