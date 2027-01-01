import { winterIcon } from "./winter-icons.js";
import { winterItem } from "./winter.js";
const icons = import.meta.glob<string>("./shop-icons/*.svg", {
  query: "?url",
  import: "default",
  eager: true,
});
const descriptions: Record<string, string> = {
  bell: "Оглушает Ильсура громким звоном",
  vacuum: "Втягивает и уменьшает Ильсура",
  dice: "Переносит Ильсура на другую сторону",
  acidBath: "Растворяет Ильсура в кислоте",
  mudBath: "Погружает в жижу. Попробуй молнию!",
  mixer: "Взбивает Ильсура. Удерживай дольше!",
  mirror: "Создаёт двойника Ильсура",
  washer: "Смывает всё, кроме синяков",
  press: "Расплющивает Ильсура в лепёшку",
  cryo: "Замораживает Ильсура в камере",
  grinder: "Превращает Ильсура в фарш",
  hen: "Наседка налетает и клюёт Ильсура",
  flock: "Целая стая атакует с разбега",
  tux: "Тёмный фрак и алая бабочка",
  mint: "Мятные перья с ноткой лайма",
  bi: "Розовые, сиреневые и синие полосы",
  "ice-prince": "Белые перья с голубыми переливами",
  tiger: "Чёрные полосы на рыжем оперении",
  rose: "Яркая фуксия и золотые акценты",
  night: "Фиолетовые перья с бирюзовым отливом",
  gold: "Золотое оперение от крыла до хвоста",
  santa: "Красная шуба с белой опушкой",
  pride: "Все цвета радуги в одном наряде",
};
export function shopCard(id: string) {
  const seasonalIcon = winterIcon(id);
  return {
    icon: seasonalIcon ?? icons["./shop-icons/" + id + ".svg"],
    description: winterItem(id)?.[2] ?? descriptions[id],
    festive: !!seasonalIcon,
  };
}
