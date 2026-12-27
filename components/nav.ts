import {
  Activity,
  FileText,
  ArrowLeftRight,
  Headset,
  House,
  LayoutDashboard,
  ListChecks,
  MessageCircleQuestion,
  Scale,
  Settings,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

export type Page = {
  href: string;
  title: string;
  about: string;
  icon: LucideIcon;
  demoOnly?: boolean;
};

export const MENU: { title?: string; pages: Page[] }[] = [
  {
    pages: [
      {
        href: "/overview",
        title: "Overview",
        about: "Your credit file at a glance",
        icon: LayoutDashboard,
      },
      {
        href: "/rate-ready",
        title: "Rate-Ready",
        about:
          "Should you ask for a lower home loan rate now, or fix something first?",
        icon: House,
      },
    ],
  },
  {
    title: "Credit file",
    pages: [
      {
        href: "/documents",
        title: "Documents",
        about: "Import and review credit files",
        icon: FileText,
      },
      {
        href: "/report-changes",
        title: "Report changes",
        about: "Compare your two latest reports",
        icon: ArrowLeftRight,
      },
      {
        href: "/disputes",
        title: "Disputes",
        about: "Check that repaid loans show as closed",
        icon: Scale,
      },
    ],
  },
  {
    title: "Improvement",
    pages: [
      {
        href: "/repayment-lab",
        title: "Repayment lab",
        about: "Split your monthly budget across your cards",
        icon: SlidersHorizontal,
      },
      {
        href: "/action-plan",
        title: "Action plan",
        about: "Your next steps, with dates",
        icon: ListChecks,
      },
      {
        href: "/progress",
        title: "Progress",
        about: "What changed, and what is verified",
        icon: Activity,
      },
    ],
  },
  {
    title: "Tools",
    pages: [
      {
        href: "/adviser-queue",
        title: "Adviser queue",
        about: "Who to call first, and why. Fictional borrowers",
        icon: Headset,
        demoOnly: true,
      },
      {
        href: "/assistant",
        title: "Assistant",
        about: "Understand your findings",
        icon: MessageCircleQuestion,
      },
      {
        href: "/settings",
        title: "Settings",
        about: "Your data on this computer",
        icon: Settings,
      },
    ],
  },
];
export const PAGES = MENU.flatMap((x) => x.pages);
