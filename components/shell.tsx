"use client";
import {
  ChevronsUpDown,
  LogOut,
  PanelLeft,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { NAMES } from "@/lib/rate-state";
import { MENU, PAGES } from "./nav";
import { Button, Logo } from "./ui";
import { post, useWorkspace } from "./workspace";

const PHONE = "(max-width: 860px)";
function useIsPhone() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(PHONE);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(PHONE).matches,
    () => false,
  );
}

export function Shell({
  startNarrow,
  children,
}: {
  startNarrow: boolean;
  children: ReactNode;
}) {
  const { user } = useWorkspace(),
    path = usePathname(),
    phone = useIsPhone(),
    [narrow, setNarrow] = useState(startNarrow), // desktop: icons only
    [open, setOpen] = useState(false), // phone: slide-over menu
    [finding, setFinding] = useState(false),
    toggle = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLElement>(null);

  const page = PAGES.find((p) => p.href === path),
    fullName = NAMES[user.name] ?? user.name,
    showMenu = phone && open;

  function press() {
    if (phone) return setOpen(!open);
    document.cookie = `narrow=${narrow ? 0 : 1}; path=/; max-age=31536000; samesite=strict`;
    setNarrow(!narrow);
  }
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFinding(true);
      }
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!showMenu) return;
    menu.current?.querySelector<HTMLElement>("a, button")?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", onKey);
    };
  }, [showMenu]);

  async function leave() {
    await post("logout").catch(() => {});
    location.assign("/"); // full load, so nothing from this profile stays in memory
  }

  return (
    <div className="app" data-narrow={narrow} data-open={showMenu}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <nav
        ref={menu}
        className="side"
        id="menu"
        aria-label="Pages"
        inert={phone && !open}
      >
        <div className="side-top">
          <Link href="/overview" aria-label="SurePath overview">
            <Logo />
          </Link>
          <button className="icon-btn phone-only" onClick={close}>
            <X aria-hidden="true" />
            <span className="sr">Close menu</span>
          </button>
        </div>
        <button className="side-search" onClick={() => setFinding(true)} title="Find a page">
          <Search aria-hidden="true" />
          <span>Find a page</span>
          <kbd>⌘K</kbd>
        </button>
        <div className="side-pages">
          {MENU.map((group, i) => (
            <div key={i}>
              {group.title && <h2>{group.title}</h2>}
              {group.pages
                .filter((p) => !p.demoOnly || user.demo)
                .map((p) => (
                  <Link
                    key={p.href}
                    href={p.href}
                    title={p.title}
                    aria-current={p.href === path ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <p.icon aria-hidden="true" />
                    <span>{p.title}</span>
                  </Link>
                ))}
            </div>
          ))}
        </div>
        <button className="who" onClick={leave} title="Switch profile">
          <b aria-hidden="true">{fullName[0]}</b>
          <span>
            {fullName}
            <small>Switch profile</small>
          </span>
          <ChevronsUpDown aria-hidden="true" />
        </button>
      </nav>
      <div className="shade" onClick={close} />

      <div className="page" inert={showMenu}>
        <div className="top">
          <button
            ref={toggle}
            className="icon-btn"
            onClick={press}
            aria-expanded={phone ? open : !narrow}
            aria-controls="menu"
          >
            <PanelLeft aria-hidden="true" />
            <span className="sr">Toggle menu</span>
          </button>
          <span className="crumb">
            <span>{fullName}</span>
            <i aria-hidden="true">/</i>
            <strong>{page?.title}</strong>
          </span>
          <span className="where">
            {user.demo ? "Demo data" : "Private"} · On this computer
          </span>
          <button className="icon-btn phone-only" onClick={leave}>
            <LogOut aria-hidden="true" />
            <span className="sr">Switch profile</span>
          </button>
        </div>
        <main id="main" key={path}>
          {children}
        </main>
      </div>
      {finding && <Finder close={() => setFinding(false)} />}
    </div>
  );
}

function Finder({ close }: { close: () => void }) {
  const { user } = useWorkspace(),
    router = useRouter(),
    box = useRef<HTMLDialogElement>(null),
    [text, setText] = useState(""),
    [at, setAt] = useState(0);
  const found = PAGES.filter(
    (p) =>
      (!p.demoOnly || user.demo) &&
      (p.title + " " + p.about).toLowerCase().includes(text.toLowerCase()),
  );
  useEffect(() => box.current?.showModal(), []);

  function go(href?: string) {
    if (!href) return;
    router.push(href);
    close();
  }
  return (
    <dialog
      ref={box}
      className="finder"
      aria-label="Find a page"
      onClose={close}
      onClick={(e) => e.target === box.current && close()}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(found[at]?.href);
        }}
      >
        <Search aria-hidden="true" />
        <input
          autoFocus
          aria-label="Page name"
          placeholder="Where do you want to go?"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (!step || !found.length) return;
            e.preventDefault();
            setAt((at + step + found.length) % found.length);
          }}
        />
      </form>
      <ul>
        {found.map((p, i) => (
          <li key={p.href}>
            <button
              data-on={i === at}
              onMouseEnter={() => setAt(i)}
              onClick={() => go(p.href)}
            >
              <p.icon aria-hidden="true" />
              <span>
                {p.title}
                <small>{p.about}</small>
              </span>
            </button>
          </li>
        ))}
        {!found.length && <li className="none">No page matches “{text}”.</li>}
      </ul>
    </dialog>
  );
}

export function PageHead({
  title,
  about,
  children,
}: {
  title: string;
  about: string;
  children?: ReactNode;
}) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        <p>{about}</p>
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

// Asks before something that cannot be undone.
export function Confirm({
  title,
  text,
  action,
  onConfirm,
  close,
}: {
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
  close: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => box.current?.showModal(), []);
  return (
    <dialog ref={box} className="confirm" onClose={close} aria-label={title}>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="actions">
        <Button variant="ghost" autoFocus onClick={close}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            onConfirm();
            close();
          }}
        >
          {action}
        </Button>
      </div>
    </dialog>
  );
}
