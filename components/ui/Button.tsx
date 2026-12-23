import Link from 'next/link';
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';

/** `ghost` is the old name for `quiet`. */
export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md';

interface ButtonBaseProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type' | 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  /** For controls sitting on the emerald sidebar or a drawer header. */
  onDark?: boolean;
  children?: ReactNode;
  fullWidth?: boolean;
}

interface ButtonAsButtonProps extends ButtonBaseProps {
  href?: undefined;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: 'button' | 'submit' | 'reset';
}

interface ButtonAsLinkProps extends ButtonBaseProps {
  href: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  type?: never;
}

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

/** The one admin button. Styled by styles/admin-controls.css (`.adm-btn`). */
export function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon = null,
  onDark = false,
  children,
  onClick,
  type = 'button',
  href,
  fullWidth = false,
  className,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const classes = [
    'adm-btn',
    `adm-btn--${variant === 'ghost' ? 'quiet' : variant}`,
    size === 'sm' ? 'adm-btn--sm' : '',
    fullWidth ? 'adm-btn--block' : '',
    onDark ? 'is-on-dark' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const content = (
    <>
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon}
      {children}
    </>
  );

  if (href) {
    const linkProps = {
      ...(rest as Record<string, unknown>),
      className: classes,
      onClick: onClick as MouseEventHandler<HTMLAnchorElement>,
      'aria-disabled': isDisabled || undefined,
      'aria-busy': loading || undefined,
    };
    // Leaving the admin is a full page load, so the admin's on-device cache stays with the admin.
    return href.startsWith('/admin') ? (
      <Link href={href} {...linkProps}>
        {content}
      </Link>
    ) : (
      <a href={href} {...linkProps}>
        {content}
      </a>
    );
  }

  return (
    <button
      {...rest}
      type={type}
      className={classes}
      onClick={onClick as MouseEventHandler<HTMLButtonElement>}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      {content}
    </button>
  );
}
