export function pageWindow(value: string, size = 24) {
  const page = Math.min(100000, Math.max(1, Number.parseInt(value, 10) || 1));
  return { page, size, query: { skip: (page - 1) * size, take: size + 1 } };
}
export const productFilter = (query: string) => {
  const term = {
    contains: query.trim().slice(0, 100),
    mode: "insensitive" as const,
  };
  return query ? { OR: [{ name: term }, { model: term }, { slug: term }] } : {};
};
