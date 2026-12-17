import { Link, type LinkProps } from "@tanstack/react-router";

/** Link discreto, abaixo de um formulário. */
export function TextLink({ to, children }: Required<Pick<LinkProps, "to">> & { children: string }) {
  return (
    <Link to={to} className="mt-5 inline-block text-xs text-primary hover:underline">
      {children}
    </Link>
  );
}
