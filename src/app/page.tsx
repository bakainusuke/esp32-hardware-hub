import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { loadAllStudioProjects } from '@/lib/studioData';
import { SpatialStudio } from '@/components/SpatialStudio';

export default async function HomePage() {
  const projects = await loadAllStudioProjects();
  if (projects.length === 0) notFound();

  const defaultSlug =
    projects.find((p) => p.profile.slug === 's3-touch-matter')?.profile.slug ??
    projects[0].profile.slug;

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
      initialSlug={defaultSlug}
      articles={articles}
    />
  );
}
