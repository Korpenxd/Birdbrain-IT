import type { MetadataRoute } from "next";

import { listedAndUnlistedProjects, projectPath } from "./lib/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/tjanster",
    "/paket",
    "/arbete",
    ...listedAndUnlistedProjects.map(projectPath),
    "/om-mig",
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
