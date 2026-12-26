import { useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "~/components/Icon";
import type { IconName } from "~/components/Icon";
import { Sheet, SheetHead } from "~/components/Sheet";

export type MenuItem = { id: string; label: string; hint: string; search: string; coin: ReactNode; value?: string };
export type MenuGroup = { id?: string; label: string; hint?: string; icon?: IconName; items: MenuItem[] };

type MenuProps = {
  title: string;
  groups: MenuGroup[];
  picks?: { label: string; items: MenuItem[] };
  selectedId: string;
  searchable: boolean;
  onPick: (id: string) => void;
  onClose: () => void;
};

export function Menu({ title, groups, picks, selectedId, searchable, onPick, onClose }: MenuProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const term = query.trim().toLowerCase();
  const tiled = groups.length > 1 && groups.every((group) => group.icon);
  const showTiles = tiled && !term && !open;
  const shown = groups
    .filter((group) => term || !open || group.id === open)
    .map((group) => ({ ...group, items: group.items.filter((item) => !term || item.search.includes(term)) }))
    .filter((group) => group.items.length);

  const row = (item: MenuItem) => (
    <button key={item.id} className="menu__item" type="button" aria-current={item.id === selectedId ? "true" : undefined} onClick={() => onPick(item.id)}>
      {item.coin}
      <span className="menu__names"><strong>{item.label}</strong><small>{item.hint}</small></span>
      {item.value ? <span className="menu__value">{item.value}</span> : item.id === selectedId && <Icon name="verified" size={18} />}
    </button>
  );

  return (
    <Sheet onClose={onClose} labelledBy="menu-title">
      <SheetHead id="menu-title" title={title} onClose={onClose} />
      {searchable && (
        <label className="field">
          <Icon name="search" size={22} />
          <input type="search" placeholder="Search gold, Nvidia, euros" aria-label="Search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      )}
      <div className="menu__list">
        {showTiles ? (
          <>
            <div className="tiles">
              {groups.map((group) => (
                <button key={group.id} type="button" className={"tile tile--" + group.id} onClick={() => setOpen(group.id || null)}>
                  <span className="tile__icon"><Icon name={group.icon as IconName} size={24} /></span>
                  <strong>{group.label}</strong>
                  <small>{group.hint}</small>
                </button>
              ))}
            </div>
            {picks && picks.items.length > 0 && (
              <>
                <p className="menu__group">{picks.label}</p>
                {picks.items.map(row)}
              </>
            )}
          </>
        ) : (
          <>
            {tiled && open && !term && <button type="button" className="mini mini--back" onClick={() => setOpen(null)}><Icon name="back" size={16} />All categories</button>}
            {shown.map((group) => (
              <div key={group.label}>
                {group.label && <p className="menu__group">{group.label}</p>}
                {group.items.map(row)}
              </div>
            ))}
            {!shown.length && <p className="hint">Nothing matches.</p>}
          </>
        )}
      </div>
    </Sheet>
  );
}
