import MinistriesHero from "./sections/MinistriesHero";
import MinistriesManifesto from "./sections/MinistriesManifesto";
import MinistriesIndex from "./sections/MinistriesIndex";
import MinistryScene from "./sections/MinistryScene";
import MinistriesInterlude from "./sections/MinistriesInterlude";
import MinistriesCalling from "./sections/MinistriesCalling";
import { MINISTRIES } from "../../content/ministries";
import "./ministries.css";

/**
 * Ministries — paper → night → paper → purple → cyan → magenta → night → paper.
 * All copy lives in src/content/ministries.ts.
 */
export default function Ministries() {
  return (
    <div className="page-ministries">
      <MinistriesHero />
      <MinistriesManifesto />
      <MinistriesIndex />
      {MINISTRIES.map((m, i) => (
        <MinistryScene key={m.id} ministry={m} index={i} />
      ))}
      <MinistriesInterlude />
      <MinistriesCalling />
    </div>
  );
}
