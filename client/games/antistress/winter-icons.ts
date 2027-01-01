const icons = import.meta.glob<string>("./winter-icons/*.{png,svg}", {
  query: "?url",
  import: "default",
  eager: true,
});
export function winterIcon(id: string) {
  return (
    icons["./winter-icons/" + id + ".png"] ??
    icons["./winter-icons/" + id + ".svg"]
  );
}
