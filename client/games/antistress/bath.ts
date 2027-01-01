// Every catalog entry belongs to exactly one bath response. The same table
// drives impact handling, contextual hints and the catalog completeness test.
export const bathRules = {
  break: [
    "Разобьёт стекло при попадании",
    "pan bat hammer anvil axe shovel club chainsaw pistol revolver rifle sniper uzi ak minigun shotgun doublebarrel sawn musket nailer silencer turret rail laser saber iceberg robot rock piano closet kamaz bike moto taxi train tractor tank ambulance chopper skate",
  ],
  blast: [
    "Взрыв рядом разобьёт ванну",
    "grenade cannon tnt mine cracker fireworks missile airstrike barrel atom implosion napalm cluster skyRocket salute torpedo comet satellite peach",
  ],
  collapse: ["Разобьёт ванну при любом прицеле", "quake apocalypse blackhole"],
  crush: ["Разобьёт ванну и запустит устройство", "press grinder mixer"],
  replace: ["Заменит ванну без осколков", "acidBath washer cryo"],
  splash: [
    "Ильсур вздрогнет и обрызгает комнату",
    "hand fist slipper slap flick cork whip beak hen duck pillow fish egg aubergine penis dildo",
  ],
  dunk: [
    "Ильсур нырнёт с головой",
    "chop coconut nest fir melon roost muscle flock",
  ],
  dizzy: [
    "Оглушит Ильсура, над головой появятся звёзды",
    "elbow headbutt guitar flash bell ring crow honey",
  ],
  jump: [
    "Ильсур подпрыгнет и плюхнется обратно",
    "uppercut kick knee racket glove rubber geyser heels",
  ],
  bob: ["Подбросит ванну вместе с Ильсуром", "spring"],
  lift: [
    "Приподнимет Ильсура над жижей",
    "gravity ufo jetpack balloon vine plunger magnet throw chain grain boomerang",
  ],
  whirl: [
    "Закрутит Ильсура и поднимет водоворот",
    "hook sweep sword storm vortex feathers pole yoyo pizza",
  ],
  surge: [
    "Перехлестнёт через бортик большой волной",
    "wave snowRoll avalanche broom sand wing smoke bananas butter banana oil hail chicks",
  ],
  spark: [
    "По жиже пробежит разряд, Ильсур затрясётся",
    "fairyLights bolt taser tesla socket emp plasma arc",
  ],
  boil: [
    "Жижа закипит и пойдёт рыжими пузырями",
    "sparklers fireGoat matchstick torch flamer lava sun dragon inferno pepper match flare",
  ],
  freeze: [
    "Заморозит жижу и Ильсура до оттаивания",
    "snowfall snowman ice snowball icicle blizzard rink nitrogen",
  ],
  pause: ["Остановит Ильсура и пузырьки", "time"],
  bind: ["На время обездвижит Ильсура", "cuffs nails"],
  warp: ["Перенесёт ванну к другой стене", "portal warp dice"],
  copy: ["Покажет двух двойников по бокам ванны", "clone mirror"],
  grow: ["Ильсур вырастет, жижа поднимется", "giant pump"],
  shrink: ["Уменьшит Ильсура до одного гребешка", "mini vacuum wand"],
  dance: [
    "Удерживай для танца в разноцветной ванне",
    "disco alien clown party mic confetti prism glam",
  ],
  hearts: [
    "Ильсура окружат сердечки, ванна порозовеет",
    "love dream kiss unicorn",
  ],
  foam: ["Взобьёт шапку пены", "soap spa soda cake"],
  rinse: ["Разбавит жижу и смоет пятна на время", "rain shower"],
  fill: ["Поднимет уровень до самого края", "mudBath poop pee"],
  stain: [
    "Окрасит содержимое ванны",
    "mandarin shuba tomato lemon berries paintball",
  ],
} as const;
export type BathEffect = keyof typeof bathRules;
const responses = new Map<string, BathEffect>();
for (const key of Object.keys(bathRules) as BathEffect[]) {
  for (const id of bathRules[key][1].split(" ")) responses.set(id, key);
}
export function bathEffect(id: string): BathEffect {
  return responses.get(id) ?? "splash";
}
export const bathHint = (id: string) => bathRules[bathEffect(id)][0];
