import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/components/legal-document";
import { legalDocuments } from "@/features/legal/services/legal-content";

export const metadata: Metadata = {
  title: "Droit de rétractation",
};

export default function RetractationPage() {
  return <LegalDocument document={legalDocuments.retractation} />;
}
