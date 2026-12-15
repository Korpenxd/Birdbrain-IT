import type { Metadata } from "next";

import { absoluteUrl, createPageMetadata, SITE_NAME, SITE_ORIGIN } from "../lib/seo";
import { getProject, projectPath } from "../lib/projects";

export function createProjectMetadata(id: string): Metadata {
  const project = getProject(id);
  return createPageMetadata({
    title: project.seo.title,
    description: project.seo.description,
    path: projectPath(project),
    image: project.cover,
  });
}

export function createProjectBreadcrumb(id: string) {
  const project = getProject(id);
  const url = absoluteUrl(projectPath(project));

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Arbete", item: absoluteUrl("/arbete") },
      { "@type": "ListItem", position: 3, name: project.seo.title, item: url },
    ],
  };
}
