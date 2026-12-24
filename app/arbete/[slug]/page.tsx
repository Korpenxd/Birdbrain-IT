import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CaseStudyPage } from "../case-page";
import { JsonLd } from "../../lib/seo";
import { listedAndUnlistedProjects } from "../../lib/projects";
import { createProjectBreadcrumb, createProjectMetadata } from "../seo";

type Props = { params: Promise<{ slug: string }> };

/** Every project in the list gets its page here. Any other address is not found. */
export const dynamicParams = false;

export function generateStaticParams() {
  return listedAndUnlistedProjects.map(({ slug }) => ({ slug }));
}

async function projectIdFrom({ params }: Props) {
  const { slug } = await params;
  return listedAndUnlistedProjects.find((project) => project.slug === slug)?.id;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const id = await projectIdFrom(props);
  return id ? createProjectMetadata(id) : {};
}

export default async function ProjectPage(props: Props) {
  const id = await projectIdFrom(props);
  if (!id) notFound();
  return (
    <>
      <JsonLd data={createProjectBreadcrumb(id)} />
      <CaseStudyPage projectId={id} />
    </>
  );
}
