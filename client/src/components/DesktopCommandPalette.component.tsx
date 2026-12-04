import {
  type FC,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { CornerDownLeft, Search, Settings, type LucideIcon } from "lucide-react";

// components
import { getSidebarGroups } from "./Navbar.component";

// i18n
import { tr } from "../i18n";

// routes
import { ROUTE_PATHS } from "../routes/routes.config";

// utils
import { COMMAND_PALETTE_EVENT, isApplePlatform } from "../utils/command-palette.util";

const DESKTOP_MEDIA = "(min-width: 768px)";

type TCommand = {
  id: string;
  group: string;
  label: string;
  icon: LucideIcon;
  run: () => void;
};

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** ⌘K / Ctrl+K on desktop: one field to reach any page. Navigation only. */
const DesktopCommandPalette: FC = () => {
  useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>("");
  const [active, setActive] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef<boolean>(false);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const close = (): void => {
    setOpen(false);
    returnFocus.current?.focus?.();
  };

  useEffect(() => {
    const show = (): void => {
      if (!window.matchMedia(DESKTOP_MEDIA).matches) return;
      returnFocus.current = document.activeElement as HTMLElement | null;
      setQuery("");
      setActive(0);
      setOpen(true);
    };
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        if (!window.matchMedia(DESKTOP_MEDIA).matches) return;
        event.preventDefault();
        if (openRef.current) setOpen(false);
        else show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(COMMAND_PALETTE_EVENT, show);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const commands = useMemo<TCommand[]>(() => {
    const pages = tr("Pagine");
    const sidebarPages = getSidebarGroups().flatMap((group) =>
      group.links.map((link) => ({
        id: link.path,
        group: pages,
        label: link.label,
        icon: link.icon,
        run: () => void navigate(link.path),
      })),
    );
    return [
      ...sidebarPages,
      {
        id: ROUTE_PATHS.settings,
        group: pages,
        label: tr("Impostazioni"),
        icon: Settings,
        run: () => void navigate(ROUTE_PATHS.settings),
      },
    ];
    // The labels follow the language: rebuilt when the palette opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, open]);

  const items = useMemo<TCommand[]>(() => {
    const term = normalize(query);
    return term ? commands.filter((command) => normalize(command.label).includes(term)) : commands;
  }, [commands, query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const run = (command: TCommand | undefined): void => {
    if (!command) return;
    setOpen(false);
    command.run();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(items[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  let lastGroup = "";
  const activeId = items[active] ? `palette-item-${active}` : undefined;

  return createPortal(
    <div
      className="at-palette"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <div
        className="at-palette__panel"
        role="dialog"
        aria-modal="true"
        aria-label={tr("Ricerca rapida")}
      >
        <label className="at-palette__field">
          <Search size={18} strokeWidth={2} aria-hidden="true" />
          <input
            ref={inputRef}
            autoFocus
            id="desktop-command-palette"
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={tr("Cerca una pagina…")}
            aria-label={tr("Cerca una pagina…")}
            role="combobox"
            aria-expanded="true"
            aria-controls="desktop-command-palette-list"
            aria-activedescendant={activeId}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </label>

        <div
          ref={listRef}
          id="desktop-command-palette-list"
          className="at-palette__list"
          role="listbox"
        >
          {items.length === 0 && <p className="at-palette__empty">{tr("Nessun risultato.")}</p>}
          {items.map((command, index) => {
            const heading = command.group !== lastGroup ? command.group : null;
            lastGroup = command.group;
            const Icon = command.icon;
            return (
              <div key={command.id} role="presentation">
                {heading && <p className="at-palette__group">{heading}</p>}
                <div
                  id={`palette-item-${index}`}
                  role="option"
                  aria-selected={index === active}
                  data-index={index}
                  className="at-palette__item"
                  onMouseMove={() => index !== active && setActive(index)}
                  onClick={() => run(command)}
                >
                  <span className="at-palette__icon" aria-hidden="true">
                    <Icon size={16} strokeWidth={2} />
                  </span>
                  <span className="at-palette__label">{command.label}</span>
                  {index === active && (
                    <CornerDownLeft className="at-palette__enter" size={14} aria-hidden="true" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <footer className="at-palette__foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {tr("per spostarti")}
          </span>
          <span>
            <kbd>↵</kbd> {tr("per aprire")}
          </span>
          <span>
            <kbd>{isApplePlatform() ? "⌘" : "Ctrl"}</kbd>
            <kbd>K</kbd> {tr("per aprire o chiudere")}
          </span>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

export default DesktopCommandPalette;
