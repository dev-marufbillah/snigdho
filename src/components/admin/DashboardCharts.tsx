"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatBDT } from "@/lib/utils";

export function RevenueChart({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b4030" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#5b4030" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e8dfd1" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(value: string) => value.slice(5).replace("-", "/")}
            tick={{ fontSize: 10, fill: "#7a6f66" }}
            axisLine={false}
            tickLine={false}
            interval={4}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#7a6f66" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))}
          />
          <Tooltip
            contentStyle={{ fontSize: 11.5, border: "1px solid #ddd3c4", borderRadius: 0, background: "#faf8f4" }}
            formatter={(value: number, name: string) =>
              name === "revenue" ? [formatBDT(value), "Revenue"] : [value, "Orders"]
            }
            labelFormatter={(label: string) => new Date(label).toDateString().slice(4)}
          />
          <Area type="monotone" dataKey="revenue" stroke="#5b4030" strokeWidth={1.6} fill="url(#revenueFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BestSellersChart({ data }: { data: { name: string; soldCount: number }[] }) {
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="#e8dfd1" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10, fill: "#7a6f66" }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fontSize: 10, fill: "#3a3430" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ fontSize: 11.5, border: "1px solid #ddd3c4", borderRadius: 0, background: "#faf8f4" }}
            formatter={(value: number) => [`${value} sold`, "Units"]}
          />
          <Bar dataKey="soldCount" fill="#8a6a51" barSize={11} radius={[0, 2, 2, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
