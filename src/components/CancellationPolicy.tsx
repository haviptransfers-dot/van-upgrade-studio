import { useTranslation } from "react-i18next";
import { cancellationFaq } from "@/data/bookingPolicy";

export default function CancellationPolicy() {
  const { t } = useTranslation();
  const policy = cancellationFaq(t);
  return <p className="mt-3 text-xs text-muted-foreground leading-relaxed"><span className="font-semibold">{policy.q}:</span> {policy.a}</p>;
}