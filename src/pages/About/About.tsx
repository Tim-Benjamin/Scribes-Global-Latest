import AboutHero from "./sections/AboutHero";
import AboutWho from "./sections/AboutWho";
import AboutBands from "./sections/AboutBands";
import AboutBiblical from "./sections/AboutBiblical";
import AboutDirection from "./sections/AboutDirection";
import AboutMinistries from "./sections/AboutMinistries";
import AboutChapters from "./sections/AboutChapters";
import AboutFinal from "./sections/AboutFinal";
import "./about.css";

/**
 * About — paper → night → paper → purple → night → cyan.
 * All copy lives in src/content/about.ts.
 */
export default function About() {
  return (
    <div className="page-about">
      <AboutHero />
      <AboutWho />
      <AboutBands />
      <AboutBiblical />
      <AboutDirection />
      <AboutMinistries />
      <AboutChapters />
      <AboutFinal />
    </div>
  );
}
