import type { MetadataRoute } from "next";

// L'aperçu local ne doit pas être indexé : il ne représente pas un service en production.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: "/",
      },
    ],
  };
}
