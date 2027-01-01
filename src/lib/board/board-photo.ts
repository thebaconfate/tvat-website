export function boardPhotoId(term: string, name: string) {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[()?]/g, "")
    .replaceAll(" ", "-");
  return `${term}/${slug}`;
}
