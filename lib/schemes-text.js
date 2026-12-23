import { plural, rupees } from "@/lib/format";
import { tr } from "@/lib/i18n-runtime";

export const units = (scheme, count) => plural(count, scheme.unit, scheme.unitMany || `${scheme.unit}s`);
export const benefitText = (scheme, benefit) =>
  scheme.type === "value_slab" ? tr("{{b}}% back", { b: benefit }) : tr("₹{{b}} a {{unit}}", { b: benefit, unit: scheme.unit });

export const nextStep = (scheme, standing) => {
  if (scheme.type === "erp") return standing.next;
  if (scheme.type === "free_goods") return tr("{{more}} more for {{n}} free", { more: units(scheme, standing.more), n: standing.nextBenefit });
  if (standing.done) return tr("Top benefit reached");
  const more = scheme.type === "value_slab" ? rupees(standing.more) : units(scheme, standing.more);
  return tr("{{more}} more for {{benefit}}", { more, benefit: benefitText(scheme, standing.nextBenefit) });
};

export const earnedText = (scheme, standing) => {
  if (!standing.earned) return tr("Nothing earned yet");
  if (scheme.type === "erp") return tr("{{x}} earned", { x: standing.earned });
  if (scheme.type === "free_goods") return tr("{{x}} free earned", { x: units(scheme, standing.earned) });
  return tr("{{x}} earned", { x: rupees(standing.earned) });
};
