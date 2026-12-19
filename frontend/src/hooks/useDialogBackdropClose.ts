import { useRef } from 'react';

export const useDialogBackdropClose = (
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  onClose: () => void
) => {
  const pressedOutsideRef = useRef(false);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return {
    onCancel: (e: React.SyntheticEvent<HTMLDialogElement>) => {
      e.preventDefault();
      onClose();
    },
    onPointerDown: (e: React.PointerEvent<HTMLDialogElement>) => {
      pressedOutsideRef.current = isOutside(e);
    },
    onPointerUp: (e: React.PointerEvent<HTMLDialogElement>) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        onClose();
      }
      pressedOutsideRef.current = false;
    },
  };
};
