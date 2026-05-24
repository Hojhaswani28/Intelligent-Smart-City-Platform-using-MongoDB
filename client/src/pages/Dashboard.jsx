import React from 'react';
import { motion } from 'framer-motion';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area
} from 'recharts';
import {
    HiOutlineArrowSmUp,
    HiOutlineArrowSmDown,
    HiOutlineLightningBolt,
    HiOutlineTruck,
    HiOutlineTrash,
    HiOutlineExclamation,
    HiOutlineCalendar,
    HiOutlineShoppingBag
} from 'react-icons/hi';
import AnnouncementFeed from '../components/AnnouncementFeed';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

const data = [
    { name: 'Mon', traffic: 40, waste: 24, utility: 20, value: 40 },
    { name: 'Tue', traffic: 30, waste: 13, utility: 22, value: 30 },
    { name: 'Wed', traffic: 20, waste: 98, utility: 22, value: 20 },
    { name: 'Thu', traffic: 27, waste: 39, utility: 20, value: 27 },
    { name: 'Fri', traffic: 18, waste: 48, utility: 21, value: 18 },
    { name: 'Sat', traffic: 23, waste: 38, utility: 25, value: 23 },
    { name: 'Sun', traffic: 34, waste: 43, utility: 21, value: 34 },
];

const StatCard = ({ title, value, icon: Icon, trend, textColor, bgColor }) => (
    <motion.div
        whileHover={{ scale: 1.02 }}
        className="glass-card flex flex-col justify-between"
    >
        <div className="flex justify-between items-start">
            <div className={`p-3 rounded-xl ${bgColor} ${textColor}`}>
                <Icon size={24} />
            </div>
            <div className={`flex items-center text-sm ${trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {trend > 0 ? <HiOutlineArrowSmUp /> : <HiOutlineArrowSmDown />}
                {Math.abs(trend)}%
            </div>
        </div>
        <div className="mt-4">
            <p className="text-slate-400 text-sm">{title}</p>
            <h3 className="text-2xl font-bold text-white">{value}</h3>
        </div>
    </motion.div>
);

const Dashboard = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const [stats, setStats] = React.useState({
        Traffic: 0,
        Waste: 0,
        Utility: 0,
        Safety: 0,
        Events: 0,
        Orders: 0
    });
    const [recentReports, setRecentReports] = React.useState([]);

    const fetchAllData = React.useCallback(async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const [traffic, waste, utility, safety, events, orders] = await Promise.all([
                axios.get('http://localhost:5000/api/traffic', config),
                axios.get('http://localhost:5000/api/waste', config),
                axios.get('http://localhost:5000/api/utility', config),
                axios.get('http://localhost:5000/api/safety', config),
                axios.get('http://localhost:5000/api/events', config),
                axios.get('http://localhost:5000/api/commerce/orders', config)
            ]);

            const all = [
                ...traffic.data.map(r => ({ ...r, module: 'Traffic' })),
                ...waste.data.map(r => ({ ...r, module: 'Waste' })),
                ...utility.data.map(r => ({ ...r, module: 'Utility' })),
                ...safety.data.map(r => ({ ...r, module: 'Safety' })),
                ...events.data.map(r => ({ ...r, module: 'Community' })),
                ...orders.data.map(r => ({ ...r, module: 'Marketplace' }))
            ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            setRecentReports(all.slice(0, 10));

            setStats({
                Traffic: traffic.data.length,
                Waste: waste.data.length,
                Utility: utility.data.length,
                Safety: safety.data.length,
                Events: events.data.length,
                Orders: orders.data.length
            });
        } catch (error) {
            console.error('Fetch error:', error);
        }
    }, [user.token]);

    React.useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    React.useEffect(() => {
        if (socket) {
            socket.on('newReport', (data) => {
                if (!data.area || data.area.toLowerCase().includes(user.area?.toLowerCase())) {
                    fetchAllData();
                    toast.success(`New ${data.type} report in your area!`);
                }
            });
            socket.on('reportUpdated', (data) => {
                if (!data.area || data.area.toLowerCase().includes(user.area?.toLowerCase())) {
                    fetchAllData();
                    toast.info(`${data.module} report status updated to ${data.status}`);
                }
            });
            socket.on('newEvent', (data) => {
                if (!data.area || data.area.toLowerCase().includes(user.area?.toLowerCase())) {
                    fetchAllData();
                    toast.success(`🎉 New Event: ${data.title}`);
                }
            });
            socket.on('orderUpdated', () => {
                fetchAllData();
            });
            return () => {
                socket.off('newReport');
                socket.off('reportUpdated');
                socket.off('newEvent');
                socket.off('orderUpdated');
            };
        }
    }, [socket, fetchAllData]);
    return (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Traffic Reports" value={stats.Traffic} icon={HiOutlineTruck} trend={12} bgColor="bg-blue-500/20" textColor="text-blue-400" />
                <StatCard title="Waste Issues" value={stats.Waste} icon={HiOutlineTrash} trend={-5} bgColor="bg-emerald-500/20" textColor="text-emerald-400" />
                <StatCard title="Utility Outages" value={stats.Utility} icon={HiOutlineLightningBolt} trend={8} bgColor="bg-amber-500/20" textColor="text-amber-400" />
                <StatCard title="Safety Alerts" value={stats.Safety} icon={HiOutlineExclamation} trend={15} bgColor="bg-rose-500/20" textColor="text-rose-400" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard title="Upcoming Events" value={stats.Events} icon={HiOutlineCalendar} trend={20} bgColor="bg-indigo-500/20" textColor="text-indigo-400" />
                <StatCard title="Active Orders" value={stats.Orders} icon={HiOutlineShoppingBag} trend={stats.Orders > 0 ? 100 : 0} bgColor="bg-purple-500/20" textColor="text-purple-400" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="lg:col-span-2 glass-card"
                >
                    <h3 className="text-xl font-bold text-white mb-6">City Operations Overview</h3>
                    <div className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data}>
                                <defs>
                                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                <XAxis dataKey="name" stroke="#94a3b8" />
                                <YAxis stroke="#94a3b8" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                                    itemStyle={{ color: '#3b82f6' }}
                                />
                                <Area type="monotone" dataKey="value" stroke="#3b82f6" fillOpacity={1} fill="url(#colorValue)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="h-full"
                >
                    <AnnouncementFeed />
                </motion.div>
            </div>

            <div className="glass-card">
                <h3 className="text-xl font-bold text-white mb-6">Recent Reports in {user.area}</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-slate-400 border-b border-white/10">
                                <th className="pb-4 font-medium">Topic</th>
                                <th className="pb-4 font-medium">Area</th>
                                <th className="pb-4 font-medium">Status</th>
                                <th className="pb-4 font-medium">Time</th>
                            </tr>
                        </thead>
                        <tbody className="text-slate-300">
                            {recentReports.length > 0 ? recentReports.map((report) => (
                                <tr key={report._id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                    <td className="py-4">{report.module} - {report.title || report.type || report.wardNumber || 'General'}</td>
                                    <td className="py-4">{report.area || `Ward ${report.wardNumber}`}</td>
                                    <td className="py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${report.status === 'Completed'
                                            ? 'bg-green-500/20 text-green-400'
                                            : report.status === 'In Progress'
                                                ? 'bg-amber-500/20 text-amber-400'
                                                : 'bg-blue-500/20 text-blue-400'
                                            }`}>
                                            {report.status}
                                        </span>
                                    </td>
                                    <td className="py-4 font-mono text-[10px] opacity-60">
                                        {new Date(report.createdAt).toLocaleTimeString()}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="4" className="py-8 text-center text-slate-500 italic">No reports found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
