import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** As cores e a fonte do Design System. A Sonner 2 só aceita por estas variáveis: classes perdem. */
const tokens = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--border)",
  "--border-radius": "var(--radius)",
  fontFamily: "inherit",
} as CSSProperties;

const Toaster = (props: ToasterProps) => <Sonner theme="dark" style={tokens} {...props} />;

export { Toaster };
