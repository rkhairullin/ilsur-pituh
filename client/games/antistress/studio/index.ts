import { kit, type Pack, type Part, type Profile } from "./kit.js";
const packs = import.meta.glob<Pack>("./pack*.ts", { eager: true });
const tools = new Map<string, { profile: Profile; draw: Pack["draw"] }>();
for (const { profiles, draw } of Object.values(packs)) {
  for (const [id, profile] of Object.entries(profiles))
    tools.set(id, { profile, draw });
}
export const profile = (id: string) => tools.get(id)?.profile;
export function decorate(id: string, part: Part) {
  const tool = tools.get(id);
  if (!tool) return false;
  tool.draw(id, kit(part));
  return tool.profile[0] !== "classic";
}
