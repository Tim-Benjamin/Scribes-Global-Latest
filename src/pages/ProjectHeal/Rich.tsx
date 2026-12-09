import { Fragment } from "react";
import type { RichText } from "../../content/project-heal";

/** Renders preserved copy, keeping the original <strong> emphasis. */
export default function Rich({ text }: { text: RichText }) {
  return (
    <>
      {text.map((run, i) => (
        <Fragment key={i}>
          {typeof run === "string" ? run : <strong>{run.strong}</strong>}
        </Fragment>
      ))}
    </>
  );
}
