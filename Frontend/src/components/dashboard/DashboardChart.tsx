import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

interface Props {
  monthlySeries: any[];
}

const DashboardChart: React.FC<Props> = ({ monthlySeries }) => {
  return (
    <div style={{ width: '100%', height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={monthlySeries.length ? monthlySeries : []} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} tickLine={false} />
          <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip
            formatter={(value: number) => [`₱${Number(value).toLocaleString()}`, '']}
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '12px',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#2E7D32"
            strokeWidth={3}
            dot={{ fill: '#2E7D32', strokeWidth: 2, r: 4 }}
            name="Revenue"
            activeDot={{ r: 6, stroke: '#2E7D32', strokeWidth: 2 }}
          />
          <Line
            type="monotone"
            dataKey="expenses"
            stroke="#FF7043"
            strokeWidth={3}
            dot={{ fill: '#FF7043', strokeWidth: 2, r: 4 }}
            name="Expenses"
            activeDot={{ r: 6, stroke: '#FF7043', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DashboardChart;
