import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "@/lib/rate-state";

type Variant = "primary" | "ghost";
const buttonClass = (variant: Variant) =>
  variant === "primary" ? "btn" : "btn ghost";

export function Button({
  variant = "primary",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={buttonClass(variant)} />;
}

export function ButtonLink({
  variant = "primary",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant)} />;
}

export function Card({
  title,
  about,
  action,
  children,
  id,
}: {
  title?: ReactNode;
  about?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <section className="card" id={id}>
      {title && (
        <header>
          <div>
            <h2>{title}</h2>
            {about && <p>{about}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export const Actions = ({ children }: { children: ReactNode }) => (
  <div className="actions">{children}</div>
);

export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={"pill " + tone}>{children}</span>
);

// A label on the left and a value on the right.
export function Row({
  label,
  note,
  children,
}: {
  label: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="row">
      <div>
        {label}
        {note && <small>{note}</small>}
      </div>
      <strong>{children}</strong>
    </div>
  );
}

export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note: ReactNode;
}) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export function Field({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

export function Pick({
  label,
  options,
  ...props
}: ComponentProps<"select"> & { label: string; options: string[] }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select {...props}>
        {options.map((x) => (
          <option key={x} value={x}>
            {x || "Choose"}
          </option>
        ))}
      </select>
    </label>
  );
}

// Becomes a list of cards on a phone, so it never scrolls sideways.
export function Table({
  columns,
  rows,
  best,
}: {
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
  best?: string;
}) {
  return (
    <table>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className={r.key === best ? "best" : undefined}>
            {r.cells.map((cell, i) => (
              <td key={columns[i]} data-label={columns[i]}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const Logo = () => (
  <span className="logo">
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M2 28 13 4h7L9 28Z" fill="#ffb224" />
      <path d="M14 28 21.500 11.500 30 28Z" fill="#fc5200" />
    </svg>
    SurePath
  </span>
);
