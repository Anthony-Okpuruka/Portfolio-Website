import { useEffect, useId, useMemo, useRef } from 'react';
import { textInteractionManager } from '../cursor/TextInteractionManager';

type AllowedTag = 'h1' | 'h2' | 'h3' | 'p' | 'span';

interface InteractiveTextProps {
  text: string;
  as?: AllowedTag;
  id?: string;
  className?: string;
}

/**
 * Dedicated accessible text wrapper for headings approved for gentle,
 * temporary autonomous particle-agent letter interactions.
 * Keeps original word wrapping, screen-reader text, and layout stability intact.
 */
export function InteractiveText({
  text,
  as = 'span',
  id,
  className = '',
}: InteractiveTextProps) {
  const reactId = useId();
  const containerRef = useRef<HTMLElement | null>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Split into words + whitespace tokens so browser line-wrapping stays identical
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const validLetters = letterRefs.current.filter(
      (el): el is HTMLSpanElement => el !== null,
    );
    textInteractionManager.registerGroup(reactId, container, validLetters);

    return () => {
      textInteractionManager.unregisterGroup(reactId);
    };
  }, [reactId, text]);

  letterRefs.current = [];
  let charIndex = 0;

  const content = (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {tokens.map((token, tIdx) => {
          if (/^\s+$/.test(token)) {
            return <span key={`ws-${tIdx}`}>{token}</span>;
          }
          return (
            <span key={`w-${tIdx}`} className="inline-block whitespace-nowrap">
              {Array.from(token).map((ch) => {
                const idx = charIndex++;
                return (
                  <span
                    key={`c-${idx}`}
                    ref={(el) => {
                      letterRefs.current[idx] = el;
                    }}
                    className="inline-block"
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </>
  );

  const Tag = as;

  return (
    <Tag
      ref={containerRef as never}
      id={id}
      className={className}
    >
      {content}
    </Tag>
  );
}
