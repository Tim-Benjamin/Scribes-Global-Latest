import MoveHero from "./sections/MoveHero";
import MoveBands from "./sections/MoveBands";
import MoveMeaning from "./sections/MoveMeaning";
import MoveAnnouncement from "./sections/MoveAnnouncement";
import MoveVideo from "./sections/MoveVideo";
import MoveWhy from "./sections/MoveWhy";
import MoveGive from "./sections/MoveGive";
import MoveFinal from "./sections/MoveFinal";
import "./project-move.css";

/**
 * Project MOVE — Ministry, Outreach, Voice, Equipment.
 * Colour rhythm: paper → night → paper → night → cyan → purple → magenta.
 */
export default function ProjectMove() {
  return (
    <div className="page-move">
      <MoveHero />
      <MoveBands />
      <MoveMeaning />
      <MoveAnnouncement />
      <MoveVideo />
      <MoveWhy />
      <MoveGive />
      <MoveFinal />
    </div>
  );
}
