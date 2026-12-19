import { asc, eq } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import {
  campusPoints,
  contentNodes,
  menuCategories,
  products,
  storefrontSettings,
} from '../../../src/db/schema.ts';
import type {
  CampusPointDTO,
  CategoryDTO,
  ContentNodeDTO,
  ContentNodeType,
  FulfillmentMode,
  ProductDTO,
  StorefrontDTO,
} from '../models/types.ts';

export async function getPublicStoreData(): Promise<{
  categories: CategoryDTO[];
  products: ProductDTO[];
  points: CampusPointDTO[];
  content: StorefrontDTO | null;
  contentNodes: ContentNodeDTO[];
}> {
  try {
    const [categoryRows, productRows, pointRows, storefrontRows, nodeRows] = await Promise.all([
      db
        .select({
          id: menuCategories.id,
          slug: menuCategories.slug,
          name: menuCategories.name,
          khmer: menuCategories.khmer,
          icon: menuCategories.icon,
        })
        .from(menuCategories)
        .where(eq(menuCategories.active, true))
        .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id)),
      db
        .select({
          id: products.id,
          slug: products.slug,
          categoryId: products.categoryId,
          name: products.name,
          khmer: products.khmer,
          imageUrl: products.imageUrl,
          description: products.description,
          descriptionKhmer: products.descriptionKhmer,
          ingredients: products.ingredients,
          allergens: products.allergens,
          priceCents: products.priceCents,
          studentCents: products.studentCents,
          lecturerCents: products.lecturerCents,
          securityCents: products.securityCents,
          staffCents: products.staffCents,
          minutes: products.minutes,
          rating: products.rating,
          badge: products.badge,
          featured: products.featured,
        })
        .from(products)
        .where(eq(products.active, true))
        .orderBy(asc(products.sortOrder), asc(products.id)),
      db
        .select({
          id: campusPoints.id,
          slug: campusPoints.slug,
          name: campusPoints.name,
          khmer: campusPoints.khmer,
          mode: campusPoints.mode,
          feeCents: campusPoints.feeCents,
        })
        .from(campusPoints)
        .where(eq(campusPoints.active, true))
        .orderBy(asc(campusPoints.id)),
      db
        .select({
          brand: storefrontSettings.brand,
          eyebrow: storefrontSettings.eyebrow,
          headline: storefrontSettings.headline,
          headlineKhmer: storefrontSettings.headlineKhmer,
          accent: storefrontSettings.accent,
          accentKhmer: storefrontSettings.accentKhmer,
          description: storefrontSettings.description,
          descriptionKhmer: storefrontSettings.descriptionKhmer,
          heroUrl: storefrontSettings.heroUrl,
          promotionTitle: storefrontSettings.promotionTitle,
          promotionText: storefrontSettings.promotionText,
          cashEnabled: storefrontSettings.cashEnabled,
        })
        .from(storefrontSettings)
        .where(eq(storefrontSettings.slug, 'home'))
        .limit(1),
      db
        .select()
        .from(contentNodes)
        .orderBy(asc(contentNodes.sortOrder), asc(contentNodes.id)),
    ]);

    return {
      categories: categoryRows,
      products: productRows,
      points: pointRows.map((p) => ({
        ...p,
        mode: p.mode as FulfillmentMode,
      })),
      content: storefrontRows[0] ?? null,
      contentNodes: nodeRows.map((node) => ({
        id: node.id,
        parentId: node.parentId,
        pageSlug: node.pageSlug,
        nodeKey: node.nodeKey,
        nodeType: node.nodeType as ContentNodeType,
        label: node.label,
        titleEn: node.titleEn,
        titleKm: node.titleKm,
        bodyEn: node.bodyEn,
        bodyKm: node.bodyKm,
        imageUrl: node.imageUrl,
        linkUrl: node.linkUrl,
        meta: (node.meta ?? {}) as Record<string, unknown>,
        sortOrder: node.sortOrder,
        isActive: node.isActive,
        updatedAt: node.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('Failed to load storefront data:', error);
    throw new Error('Could not load the campus menu. Please try again later.', {
      cause: error,
    });
  }
}
