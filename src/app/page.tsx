import Link from "next/link";
import { Users, MessageSquare, BookOpen } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const stats = [
  {
    title: "Số học sinh",
    value: "—",
    description: "Tổng số học sinh trong hệ thống",
    icon: Users,
    href: "/students",
  },
  {
    title: "Nhận xét mẫu",
    value: "—",
    description: "Mẫu nhận xét theo Thông tư 27",
    icon: MessageSquare,
    href: "/comments",
  },
  {
    title: "Môn học",
    value: "—",
    description: "Số môn học được đánh giá",
    icon: BookOpen,
    href: "/assessment",
  },
];

export default function Home() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Chào mừng đến với EduEval Auto
        </h2>
        <p className="text-muted-foreground">
          Tự động hóa nhận xét đánh giá học sinh theo Thông tư 27/2020/TT-BGDĐT
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.href} href={stat.href}>
            <Card className="transition-colors hover:border-primary/50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <stat.icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <CardDescription className="mt-1">
                  {stat.description}
                </CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
