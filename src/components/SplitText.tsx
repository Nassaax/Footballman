import { Fragment } from "react";

/**
 * Titre découpé en mots qui montent un à un derrière un masque.
 * Les lecteurs d'écran lisent la phrase entière, une seule fois.
 */
export function SplitText({ text, delay = 0 }: { text: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="split">
        {/* L'espace reste hors du masque : en fin de bloc inline, il serait avalé. */}
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="split-mask">
              <span className="split-word" style={{ "--i": i, "--d": `${delay}s` } as React.CSSProperties}>
                {w}
              </span>
            </span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </>
  );
}
