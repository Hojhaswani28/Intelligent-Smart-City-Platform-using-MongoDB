import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiRefresh, HiOutlineUpload, HiOutlineRefresh } from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';

const Safety = () => {
    const [reports, setReports] = useState([]);
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        type: 'Crime',
        severity: 'Medium',
        area: '',
        description: ''
    });



    const fetchReports = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/safety', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setReports(data);
        } catch (error) {
            toast.error('Failed to fetch reports');
        }
    };

    const socket = useSocket();

    useEffect(() => {
        fetchReports();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('reportUpdated', (data) => {
                fetchReports();
                toast.success(`Safety alert status: ${data.status}`);
                if (data.module === 'Safety') {
                    if (data.status === 'Completed') {
                        toast.success('Safety incident handled.', { icon: '🛡️' });
                    } else if (data.status === 'In Progress') {
                        toast.loading('Authorities are currently handling your report...', { icon: '🚔' });
                    }
                }
            });
            return () => socket.off('reportUpdated');
        }
    }, [socket]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            console.log(`Submitting Safety report in area: ${user.area}`);
            const reportData = { ...formData, area: user.area };
            await axios.post('http://localhost:5000/api/safety', reportData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Alert sent to authorities');
            setFormData({ ...formData, area: '', description: '' });
            fetchReports();
        } catch (error) {
            toast.error('Failed to submit');
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-white">
            {user.role !== 'Admin' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card border-rose-500/30">
                    <h2 className="text-xl font-bold mb-6 text-rose-400">Public Safety Emergency</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Incident Type</label>
                            <select
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                value={formData.type}
                                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
                            >
                                <option value="Crime">Crime</option>
                                <option value="Fire">Fire</option>
                                <option value="Flood">Flood</option>
                                <option value="Accident">Accident</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Severity</label>
                            <div className="flex space-x-2">
                                {['Low', 'Medium', 'High', 'Critical'].map(level => (
                                    <button
                                        key={level}
                                        type="button"
                                        className={`flex-1 py-1 text-xs rounded border ${formData.severity === level ? 'bg-rose-600 border-rose-500 text-white' : 'bg-slate-700 border-slate-600 text-slate-400'}`}
                                        onClick={() => setFormData((prev) => ({ ...prev, severity: level }))}
                                    >{level}</button>
                                ))}
                            </div>
                        </div>
                        <div className="hidden">
                            <label className="block text-sm text-slate-400 mb-1">Area</label>
                            <input
                                type="text"
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                value={user.area}
                                readOnly
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Description</label>
                            <textarea
                                required
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 h-20 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                value={formData.description}
                                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                            ></textarea>
                        </div>

                        <button type="submit" className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all shadow-lg shadow-red-900/20">SEND EMERGENCY ALERT</button>
                    </form>
                </motion.div>
            )}

            <div className={`${user.role === 'Admin' ? 'lg:col-span-3' : 'lg:col-span-2'} glass-card`}>
                <h2 className="text-xl font-bold mb-6">Critical Alerts Feed</h2>
                <div className="space-y-4">
                    {reports.map((report) => (
                        <div key={report._id} className={`p-4 rounded-xl border-l-4 transition-all hover:bg-white/5 ${report.severity === 'Critical' ? 'bg-red-500/10 border-red-500' : 'bg-slate-700/30 border-slate-500'}`}>
                            <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-500">{new Date(report.createdAt).toLocaleString()}</span>
                                <div className="flex gap-2">
                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 w-fit ${report.status === 'Completed'
                                        ? 'bg-green-500/20 text-green-400 border border-green-500/20'
                                        : report.status === 'In Progress'
                                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20 shadow-[0_0_10px_rgba(251,191,36,0.1)]'
                                            : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                                        }`}>
                                        {report.status === 'In Progress' && <HiOutlineRefresh className="animate-spin-slow" size={10} />}
                                        {report.status}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${report.severity === 'Critical' ? 'bg-red-500 text-white' : 'bg-slate-600 text-slate-300'}`}>
                                        {report.severity}
                                    </span>
                                </div>
                            </div>
                            <h4 className="font-bold mt-1 uppercase text-slate-100">{report.type} reported in {report.area}</h4>
                            <p className="text-sm text-slate-400 mt-2">{report.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Safety;
