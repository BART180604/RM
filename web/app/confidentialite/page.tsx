import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/components/legal-document";
import { legalDocuments } from "@/features/legal/services/legal-content";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
};

export default function ConfidentialitePage() {
  return <LegalDocument document={legalDocuments.confidentialite} />;
}
