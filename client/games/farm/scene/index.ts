import type { Scene } from "../../../core/game";
import { paintBackdrop } from "../backdrop";
import { goFishing } from "./fishing";
import { paintEarth, paintFree, paintGrass, paintHome } from "./ground";
import { paintHall, prizeOf } from "./hall";
import { paintLink } from "./link";
import { packPlot } from "./pack";
import { paintPortrait } from "./people";
import { paintPot } from "./pot";
import { moves } from "./moves";
import { paintNews } from "./news";
import { paintPlant, paintPlot } from "./plot";
import { readerAt } from "./reader";
import { paintStrip, stripLanes } from "./strip";

export const farmScene: Scene = {
  backdrop: paintBackdrop,
  ground: paintGrass,
  home: paintHome,
  earth: paintEarth,
  free: paintFree,
  plot: paintPlot,
  strip: paintStrip,
  figure: readerAt,
  pastime: goFishing,
  lanes: stripLanes,
  portrait: paintPortrait,
  plant: paintPlant,
  link: paintLink,
  pack: packPlot,
  hall: paintHall,
  prize: prizeOf,
  pot: paintPot,
  news: paintNews,
  moves,
};
