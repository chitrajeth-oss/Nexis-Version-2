import {
  Calendar,
  Inbox,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  type LucideIcon,
  Users,
} from "lucide-react";

export interface NavSubItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Nexis",
    items: [
      {
        title: "Today",
        url: "/today",
        icon: LayoutDashboard,
      },
      {
        title: "Inbox",
        url: "/inbox",
        icon: Inbox,
      },
      {
        title: "Views",
        url: "/views",
        icon: ListTodo,
        subItems: [
          {
            title: "New Leads",
            url: "/views/new-leads",
          },
          {
            title: "No Reply 24h",
            url: "/views/no-reply-24h",
          },
          {
            title: "Follow Up Today",
            url: "/views/follow-up-today",
          },
          {
            title: "Hot Leads",
            url: "/views/hot-leads",
          },
          {
            title: "Long-Term Nurture",
            url: "/views/long-term-nurture",
          },
        ],
      },
      {
        title: "All Leads",
        url: "/inbox",
        icon: Users,
      },
    ],
  },
];