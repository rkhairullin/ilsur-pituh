function item(
  id: string,
  name: string,
  icon: string,
  burst: string,
  interval: number,
  push: number,
  lift: number,
  tilt: number,
) {
  return { id, name, icon, burst, interval, push, lift, tilt };
}
export const items = [
  item("fist", "Кулак", "👊", "💥", 360, 2, 2, 0.5),
  item("slipper", "Тапок", "🩴", "💨", 260, 1.4, 1, 0.85),
  item("pan", "Сковорода", "🍳", "⭐", 590, 4, 3, 1.55),
  item("bat", "Бита", "🏏", "💫", 720, 8, 5, 1.4),
  item("egg", "Яйцо", "🥚", "🍳", 330, 0.8, 1, 0.3),
  item("melon", "Арбуз", "🍉", "🍉", 800, 3, 4, 1.2),
  item("pistol", "Пистолет", "🔫", "✨", 160, 3, 0.8, 0.4),
  item("grenade", "Граната", "💣", "🔥", 980, 6, 8, 1.6),
  item("bolt", "Молния", "⚡", "⚡", 230, 0, 2, 0.6),
  item("ice", "Заморозка", "🧊", "❄️", 750, 0, 0, 0),
  item("gravity", "Гравипушка", "🧲", "🌀", 240, 0, 4, 0.2),
  item("spring", "Батут", "🥁", "⬆️", 1150, 0, 8.5, 0.12),
  item("storm", "Торнадо", "🌪️", "🌪️", 300, 3, 3, 1.5),
  item("love", "Стрела Купидона", "💘", "💕", 540, 1, 3, 0.35),
  item("disco", "Диско-шар", "🪩", "🎶", 340, 2, 2.6, 0.65),
];
export type Item = (typeof items)[number];
