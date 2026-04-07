import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

import { useAsync } from "../hooks/useAsync";
import { attendanceService } from "../services/endpoints";

const ReportsPage = () => {
  const date = new Date().toISOString().slice(0, 10);
  const daily = useAsync(async () => (await attendanceService.daily(date)).data, [date]);

  const statusBreakdown = useMemo(() => {
    const rows = daily.data || [];
    const obj = { present: 0, late: 0, absent: 0 };
    rows.forEach((r) => {
      obj[r.status] = (obj[r.status] || 0) + 1;
    });
    return Object.entries(obj).map(([status, count]) => ({ status, count }));
  }, [daily.data]);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h3 className="mb-3 text-lg font-bold">Daily Status Distribution</h3>
        <div className="h-[240px]">
          <ResponsiveContainer>
            <BarChart data={statusBreakdown}>
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#00a884" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="mb-3 text-lg font-bold">Export Reports</h3>
        <a className="rounded-lg bg-teal-600 px-4 py-2 font-semibold text-white" href={attendanceService.exportCsvUrl()} target="_blank" rel="noreferrer">
          Download Today CSV
        </a>
      </div>
    </div>
  );
};

export default ReportsPage;
