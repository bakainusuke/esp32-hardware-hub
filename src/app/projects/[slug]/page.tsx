import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { getAllProjectSlugs } from '@/lib/projects';
import { loadAllStudioProjects } from '@/lib/studioData';
import { SpatialStudio } from '@/components/SpatialStudio';

export async function generateStaticParams() {
  const slugs = await getAllProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await loadAllStudioProjects();
  const match = projects.find((p) => p.profile.slug === slug);
  if (!match) return { title: 'Project Not Found' };
  return {
    title: `${match.profile.title} | ESP32 Spatial Studio`,
    description: match.profile.summary,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await loadAllStudioProjects();
  const match = projects.find((p) => p.profile.slug === slug);
  if (!match) notFound();

  const articles: Record<string, { vi: React.ReactNode; en: React.ReactNode }> = {};
  for (const proj of projects) {
    articles[proj.profile.slug] = {
      vi: <MDXRemote source={proj.articleMdx} />,
      en: <MDXRemote source={proj.articleEnMdx} />,
    };
  }

  return (
    <SpatialStudio
      projects={projects}
      initialSlug={match.profile.slug}
      articles={articles}
    />
  );
}
