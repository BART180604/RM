import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/components/legal-document";
import { legalDocuments } from "@/features/legal/services/legal-content";

export const metadata: Metadata = {
  title: "Mentions légales",
};

export default function MentionsLegalesPage() {
  return <LegalDocument document={legalDocuments.mentions} />;
}
