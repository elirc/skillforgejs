import { SiteShell } from "@/components/site-shell";
import { CatalogClient } from "@/features/catalog/catalog-client";
import { getCatalogData } from "@/features/catalog/queries";
import { readCatalogFilters } from "@/features/catalog/catalog-model";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tracks | Skillforge",
};

export default async function TracksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const data = await getCatalogData(readCatalogFilters(await searchParams));

  return (
    <SiteShell>
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Tracks</h1>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-400">
          Follow a curriculum, explore a concept, or sharpen your skills in a hands-on workshop.
        </p>
      </div>
      <CatalogClient data={data} />
    </SiteShell>
  );
}
