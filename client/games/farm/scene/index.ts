import type { Scene } from "../../../core/game";
import { paintBackdrop } from "../backdrop";
import { paintGrass } from "./ground";
import { paintLink } from "./link";
import { packPlot } from "./pack";
import { paintPot } from "./pot";
import { moves } from "./people";
import { paintNews } from "./news";
import { paintPlant, paintPlot } from "./plot";
import { paintStrip, stripLanes } from "./strip";

export const farmScene: Scene = {
  backdrop: paintBackdrop,
  ground: paintGrass,
  plot: paintPlot,
  strip: paintStrip,
  lanes: stripLanes,
  plant: paintPlant,
  link: paintLink,
  pack: packPlot,
  pot: paintPot,
  news: paintNews,
  moves,
};
