import { useAccount } from "@/api/queries";
import { accountStrings } from "@/i18n/pt-br-account";

/** As iniciais do primeiro e do último nome. */
const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.at(-1) : undefined;
  return [words[0], last].map((word) => word?.charAt(0).toUpperCase() ?? "").join("");
};

/** De quem é a conta aberta. */
export function AccountBadge() {
  const { data: account } = useAccount();
  if (!account) return null;
  return (
    <div className="flex items-center gap-2.5 border-l border-border pl-3 sm:pl-4">
      <div className="grid h-8 w-8 place-items-center rounded-full border border-primary/30 bg-orange-soft text-[11px] font-semibold text-primary">
        {initialsOf(account.name)}
      </div>
      <div className="hidden leading-tight xl:block">
        <p className="max-w-40 truncate text-xs font-medium">{account.name}</p>
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          {accountStrings.roles[account.role]}
        </p>
      </div>
    </div>
  );
}
