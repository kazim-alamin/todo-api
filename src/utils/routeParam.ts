export const getRouteParam = (
  value: string | string[] | undefined,
): string | undefined => {
  return typeof value === "string" ? value : value?.[0];
};
