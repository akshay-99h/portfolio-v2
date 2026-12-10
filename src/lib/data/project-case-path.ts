export function projectCaseSlug(slug: string) {
  return slug === "supplier-catalog-cleaner" ? "catalog-cleaner" : slug;
}

export function projectCasePath(slug: string) {
  return `/projects/${projectCaseSlug(slug)}`;
}
