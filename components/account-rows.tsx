import { money } from "@/lib/format";
import type { Report } from "@/lib/types";
import { Row } from "./ui";

export const AccountRows = ({ report }: { report: Report }) =>
  report.accounts.map((a) => (
    <Row
      key={a.bank + a.num}
      label={`${a.bank} ••${a.num}`}
      note={`${a.type}, ${a.status.toLowerCase()}`}
    >
      {money(a.balance)}
      {a.limit ? ` of ${money(a.limit)}` : ""}
    </Row>
  ));
