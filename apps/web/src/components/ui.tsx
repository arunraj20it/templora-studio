import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "./ui/button";
export { Button as B };
export function Icon({
  title,
  children,
  onClick,
  disabled,
  active = false,
}: {
  title: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={active ? "active" : ""}
    >
      {children}
    </Button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="row spread">
        <h2>{title}</h2>
        <Icon title="Close" onClick={close}>
          <X />
        </Icon>
      </div>
      {children}
    </dialog>
  );
}
export function fail(e: unknown) {
  alert(e instanceof Error ? e.message : String(e));
}
