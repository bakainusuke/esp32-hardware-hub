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
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bakainusuke.github.io/esp32-hardware-hub'
  ).replace(/\/+$/, '');
  const ogImageUrl = `${siteUrl}/og-preview.png`;
  const title = `${match.profile.title} | ESP32 Spatial Studio`;
  return {
    title,
    description: match.profile.summary,
    openGraph: {
      type: 'website',
      url: `${siteUrl}/projects/${slug}/`,
      title,
      description: match.profile.summary,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: match.profile.summary,
      images: [ogImageUrl],
    },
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
