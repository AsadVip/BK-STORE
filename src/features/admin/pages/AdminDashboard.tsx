import { DollarSign, ShoppingCart, Users, AlertTriangle } from "lucide-react";
import { isRealizedOrderStatus, useAdminKpis, useAdminOrders } from "@/features/admin/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
    ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    PieChart, Pie, Cell, Legend,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
    pending: "#FF9800",
    confirmed: "#404040",
    processing: "#171717",
    shipped: "#2196F3",
    delivered: "#2E7D32",
    cancelled: "#C62828",
    refunded: "#9E9E9E",
};

const STATUS_BADGE_VARIANTS: Record<string, "default" | "secondary" | "success" | "warning" | "danger"> = {
    pending: "warning",
    confirmed: "default",
    approved: "default",
    processing: "default",
    shipped: "default",
    delivered: "success",
    cancelled: "danger",
    refunded: "secondary",
};

export default function AdminDashboard() {
    const { data: kpis, isLoading } = useAdminKpis();
    const { data: orders } = useAdminOrders();

    // Build realized sales-over-time (last 7 days, approved/confirmed & delivered only).
    const revenueData = (() => {
        const days: { date: string; revenue: number }[] = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().slice(0, 10);
            const rev = (orders ?? [])
                .filter((o) => isRealizedOrderStatus(o.status) && (o.placed_at || "").slice(0, 10) === key)
                .reduce((s, o) => s + Number(o.grand_total || 0), 0);
            days.push({ date: d.toLocaleDateString("en-US", { weekday: "short" }), revenue: Math.round(rev) });
        }
        return days;
    })();

    // Order status breakdown.
    const statusData = (() => {
        const counts = new Map<string, number>();
        (orders ?? []).forEach((o) => counts.set(o.status, (counts.get(o.status) ?? 0) + 1));
        return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
    })();

    if (isLoading || !kpis) {
        return (
            <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
                </div>
                <Skeleton className="h-72 rounded-2xl" />
            </div>
        );
    }

    const kpiCards = [
        {
            label: "Total Sales (Approved & Delivered)",
            value: formatCurrency(kpis.totalRevenue),
            subtext: `${kpis.realizedOrdersCount} approved/delivered · Today ${formatCurrency(kpis.todayRevenue)}`,
            icon: DollarSign,
        },
        {
            label: "Orders Today",
            value: String(kpis.ordersToday),
            subtext: `${kpis.pendingOrdersCount} pending approval`,
            icon: ShoppingCart,
        },
        {
            label: "New Customers",
            value: String(kpis.newCustomers),
            subtext: `${kpis.totalOrders} total orders`,
            icon: Users,
        },
        {
            label: "Low Stock Alerts",
            value: String(kpis.lowStockCount),
            subtext: "Variants below 5 units",
            icon: AlertTriangle,
        },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="font-serif text-2xl font-semibold">Dashboard</h1>
                <p className="text-sm text-text-secondary">
                    Overview of your store performance. Sales totals include only approved (confirmed) and delivered orders.
                </p>
            </div>

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {kpiCards.map((k) => (
                    <Card key={k.label}>
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-btn-primary/10 text-btn-primary">
                                    <k.icon className="h-5 w-5" />
                                </div>
                            </div>
                            <p className="mt-3 text-2xl font-semibold">{k.value}</p>
                            <p className="text-sm font-medium text-text-primary">{k.label}</p>
                            <p className="mt-1 text-xs text-text-secondary">{k.subtext}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardContent className="p-6">
                        <h2 className="mb-4 font-serif text-lg font-semibold">
                            Sales &amp; Profit (Last 7 Days — Approved &amp; Delivered)
                        </h2>
                        <ResponsiveContainer width="100%" height={280}>
                            <LineChart data={revenueData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                <XAxis dataKey="date" stroke="#B6B6B6" fontSize={12} />
                                <YAxis stroke="#B6B6B6" fontSize={12} />
                                <Tooltip contentStyle={{ background: "#1B1B1D", border: "1px solid #333", borderRadius: 12 }} />
                                <Line type="monotone" dataKey="revenue" stroke="#0EA5E9" strokeWidth={2.5} dot={{ fill: "#0EA5E9" }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-6">
                        <h2 className="mb-4 font-serif text-lg font-semibold">Order Status</h2>
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                    {statusData.map((entry) => (
                                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? "#0D0D0D"} />
                                    ))}
                                </Pie>
                                <Legend wrapperStyle={{ fontSize: 12 }} />
                                <Tooltip contentStyle={{ background: "#1B1B1D", border: "1px solid #333", borderRadius: 12 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Recent orders */}
            <Card>
                <CardContent className="p-6">
                    <h2 className="mb-4 font-serif text-lg font-semibold">Recent Orders</h2>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(orders ?? []).slice(0, 10).map((o) => (
                                <TableRow key={o.id}>
                                    <TableCell className="font-medium">{o.order_number}</TableCell>
                                    <TableCell className="text-text-secondary">{formatDate(o.placed_at)}</TableCell>
                                    <TableCell><Badge variant={STATUS_BADGE_VARIANTS[o.status] ?? "secondary"}>{o.status}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(o.grand_total)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
