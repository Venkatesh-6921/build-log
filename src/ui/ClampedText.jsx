import { useLayoutEffect, useRef, useState } from "react";

// Entry text is clamped to three lines. The button only exists when the text
// really overflows, so a short entry never grows a pointless control.
export function ClampedText({ text, onOpen }) {
  const textRef = useRef(null);
  const [clipped, setClipped] = useState(false);

  useLayoutEffect(() => {
    const element = textRef.current;
    if (!element) return;

    const measure = () =>
      setClipped(element.scrollHeight - element.clientHeight > 1);

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  return (
    <>
      <p ref={textRef} className="entry__text">
        {text}
      </p>
      {clipped ? (
        <button
          className="entry__more"
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
        >
          Read the rest
        </button>
      ) : null}
    </>
  );
}
