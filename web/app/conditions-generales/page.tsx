import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/components/legal-document";
import { legalDocuments } from "@/features/legal/services/legal-content";

export const metadata: Metadata = {
  title: "Conditions générales",
};

export default function ConditionsGeneralesPage() {
  return <LegalDocument document={legalDocuments.conditions} />;
}
