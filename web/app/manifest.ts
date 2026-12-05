import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RestauManager",
    short_name: "RestauManager",
    description: "Gestion des commandes, de la production, des livraisons et de la caisse",
    start_url: "/connexion",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F1ECDF",
    theme_color: "#174C3A",
    lang: "fr",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
