import type { AnchorHTMLAttributes, ReactNode } from 'react';

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  external?: boolean;
  children: ReactNode;
}

export function Link({ href, external, children, className = '', ...rest }: LinkProps) {
  const isExternal = external ?? /^https?:\/\//i.test(href);

  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        className={`inline-flex items-center gap-1 ${className}`}
        {...rest}
      >
        <span>{children}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-3.5 w-3.5 shrink-0"
        >
          <path d="M6 3h7v7M13 3L6 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  return (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  );
}
