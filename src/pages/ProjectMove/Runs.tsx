import { Fragment } from "react";
import type { Run } from "../../content/project-move";

/** Renders preserved copy runs, keeping the old page's bold emphasis. */
export default function Runs({ runs, markClass = "mv-mark" }: { runs: Run[]; markClass?: string }) {
  return (
    <>
      {runs.map((r, i) => (
        <Fragment key={i}>{r.strong ? <strong className={markClass}>{r.text}</strong> : r.text}</Fragment>
      ))}
    </>
  );
}
