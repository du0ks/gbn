import type { ReactNode } from 'react';
import { openApplication } from './ApplicationModal';

/** Üyelik butonları başvuru formunu (ekranın önüne açılan pencere) açar. */
export default function MembershipButton({
  className,
  children,
  onClick,
}: {
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onClick?.();
        openApplication();
      }}
    >
      {children}
    </button>
  );
}
