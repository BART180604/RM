import type { MetadataRoute } from "next";

// Le site reste hors indexation publique tant que la publication n'est pas activée.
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
