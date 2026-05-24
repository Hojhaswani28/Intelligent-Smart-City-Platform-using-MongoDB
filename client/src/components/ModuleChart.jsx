import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = {
    'Completed': '#10b981', // Green
    'Delivered': '#10b981',
    'Resolved': '#10b981',
    'Approved': '#3b82f6',  // Blue (Updated for unique differentiation)
    'In Progress': '#f97316', // Orange (Updated for unique differentiation)
    'Processing': '#3b82f6',
    'Dispatched': '#3b82f6',
    'On the Way': '#a855f7',  // Purple (Updated)
    'Pending': '#f59e0b',     // Yellow/Amber
    'Active': '#ef4444',
    'Rejected': '#ef4444',
    'Cancelled': '#64748b',
    'Other': '#94a3b8'
};

const ModuleChart = ({ data, title }) => {
    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-slate-900/90 border border-white/10 p-3 rounded-lg shadow-xl backdrop-blur-md">
                    <p className="text-sm font-bold text-white">{payload[0].name}</p>
                    <p className="text-xs text-slate-400">Count: <span className="text-blue-400 font-mono">{payload[0].value}</span></p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="flex flex-col items-center justify-center h-full min-h-[300px]">
            <h4 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest">{title} Status Distribution</h4>
            <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            animationBegin={0}
                            animationDuration={1500}
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[entry.name] || COLORS['Other']} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value) => <span className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter">{value}</span>}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default ModuleChart;
