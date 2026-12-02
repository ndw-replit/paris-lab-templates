import { forwardRef, useCallback, useLayoutEffect, useRef, type ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";

/** Textarea that grows with its content so brief text is never cut off. */
export const AutoTextarea = forwardRef<HTMLTextAreaElement, ComponentProps<typeof Textarea>>(({ value, ...props }, ref) => {
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const setRefs = useCallback(
    (el: HTMLTextAreaElement | null) => {
      inner.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );

  const fit = useCallback(() => {
    const el = inner.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(fit, [value, fit]);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== width) {
        width = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  return <Textarea ref={setRefs} value={value} rows={1} {...props} style={{ overflow: "hidden", ...props.style }} />;
});
AutoTextarea.displayName = "AutoTextarea";
