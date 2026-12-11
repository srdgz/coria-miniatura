import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./Dropdown.module.css";

type DropdownProps = {
  readonly label: ReactNode;
  readonly accessibleLabel?: string;
  readonly align?: "start" | "end";
  readonly foldable?: boolean;
  readonly className?: string;
  readonly children: (close: () => void) => ReactNode;
};

export function Dropdown({
  label,
  accessibleLabel,
  align = "start",
  foldable = false,
  className,
  children,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target) !== true) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
  };

  return (
    <div
      ref={root}
      className={`${styles.dropdown} ${className ?? ""}`}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || root.current?.contains(event.relatedTarget) !== true)
          setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={id}
        aria-label={accessibleLabel}
        onClick={() => {
          setOpen(!open);
        }}
      >
        {label}
        <svg className={styles.caret} viewBox="0 0 10 6" aria-hidden="true" focusable="false">
          <path d="M1 1l4 4 4-4" />
        </svg>
      </button>
      <div id={id} className={styles.menu} data-align={align} data-foldable={foldable} hidden={!open}>
        {children(close)}
      </div>
    </div>
  );
}
