import { motion } from 'motion/react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { SPRING, useReturnFocus } from '../lib/index.ts';
import { IconButton } from './icon-button.tsx';

interface Props {
  title: string;
  onClose(): void;
  children: ReactNode;
}

export function Dialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useReturnFocus(ref);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <motion.dialog
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING}
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="panel-title">
        <h2>{title}</h2>
        <IconButton icon="close" label="Đóng" hint="Đóng, hỏi lại nếu có thay đổi chưa lưu" side="left" onClick={onClose} />
      </div>
      {children}
    </motion.dialog>
  );
}
