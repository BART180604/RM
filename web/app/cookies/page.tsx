import type { Metadata } from "next";
import { LegalDocument } from "@/features/legal/components/legal-document";
import { legalDocuments } from "@/features/legal/services/legal-content";

export const metadata: Metadata = {
  title: "Cookies et stockage",
};

export default function CookiesPage() {
  return <LegalDocument document={legalDocuments.cookies} />;
}
