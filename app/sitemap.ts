import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/tjanster",
    "/paket",
    "/arbete",
    "/arbete/btc-backtest-hub",
    "/arbete/pixelmani",
    "/arbete/pixelmagi",
    "/om-mig",
    "/process",
    "/insikter",
    "/insikter/5-saker-innan-ett-nytt-projekt",
    "/insikter/darfor-enkel-design-ar-bast",
    "/insikter/driva-eget-som-utvecklare",
    "/verktyg",
    "/kontakt",
    "/integritet",
  ];

  return routes.map((route) => ({
    url: `https://birdbrain.it${route}`,
  }));
}
