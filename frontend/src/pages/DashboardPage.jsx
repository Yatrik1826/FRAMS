import {
  ArcElement,
  Chart as ChartJS,
  Legend,
  Tooltip,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { LineChart, Line, XAxis, YAxis, Tooltip as ReTooltip, ResponsiveContainer, CartesianGrid } from "recharts";

import { useAsync } from "../hooks/useAsync";
import { attendanceService } from "../services/endpoints";

ChartJS.register(ArcElement, Tooltip, Legend);

const DashboardPage = () => {
  const now = new Date();
  const summary = useAsync(async () => (await attendanceService.dashboard()).data, []);
  const monthly = useAsync(async () => (await attendanceService.monthly(now.getUTCFullYear(), now.getUTCMonth() + 1)).data, []);

  const s = summary.data || {
    totalStudents: 0,
    presentToday: 0,
    absentToday: 0,
    attendancePercentage: 0,
  };

  const doughnutData = {
    labels: ["Present", "Absent"],
    datasets: [{ data: [s.presentToday, s.absentToday], backgroundColor: ["#00a884", "#f3722c"] }],
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-4">
        {[
          ["Total Students", s.totalStudents],
          ["Present Today", s.presentToday],
          ["Absent Today", s.absentToday],
          ["Attendance %", `${s.attendancePercentage}%`],
        ].map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-xs" style={{ color: "var(--muted)" }}>{label}</p>
            <p className="mt-2 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-lg font-bold">Today Snapshot</h3>
          <Doughnut data={doughnutData} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-lg font-bold">Monthly Attendance Trend</h3>
          <div className="h-[280px]">
            <ResponsiveContainer>
              <LineChart data={monthly.data || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <ReTooltip />
                <Line type="monotone" dataKey="count" stroke="#00897b" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
