import { plural, rupees } from "@/lib/format";

export const units = (scheme, count) => plural(count, scheme.unit, scheme.unitMany || `${scheme.unit}s`);
export const benefitText = (scheme, benefit) => (scheme.type === "value_slab" ? `${benefit}% back` : `₹${benefit} a ${scheme.unit}`);

export const nextStep = (scheme, standing) => {
  if (scheme.type === "erp") return standing.next;
  if (scheme.type === "free_goods") return `${units(scheme, standing.more)} more for ${standing.nextBenefit} free`;
  if (standing.done) return "Top benefit reached";
  return `${scheme.type === "value_slab" ? rupees(standing.more) : units(scheme, standing.more)} more for ${benefitText(scheme, standing.nextBenefit)}`;
};

export const earnedText = (scheme, standing) => {
  if (scheme.type === "erp") return standing.earned ? `${standing.earned} earned` : "Nothing earned yet";
  if (scheme.type === "free_goods") return standing.earned ? `${units(scheme, standing.earned)} free earned` : "Nothing earned yet";
  return standing.earned ? `${rupees(standing.earned)} earned` : "Nothing earned yet";
};
