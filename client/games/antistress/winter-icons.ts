const icons = import.meta.glob<string>("./winter-icons/*.png", {
  query: "?url",
  import: "default",
  eager: true,
});
export function winterIcon(id: string) {
  return icons["./winter-icons/" + id + ".png"];
}
