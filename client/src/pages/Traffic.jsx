import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiOutlineUpload, HiOutlineExclamationCircle, HiRefresh } from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';

const Traffic = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        area: '',
        description: '',
        congestionLevel: 'Low',
        image: ''
    });

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setFormData((prev) => ({ ...prev, image: reader.result }));
            };
        }
    };

    const fetchReports = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/traffic', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setReports(data);
            setLoading(false);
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
                if (data.module === 'Traffic') {
                    fetchReports();
                    // Add a general status change notification toast
                    if (data.status) {
                        toast.success(`Traffic report status: ${data.status}`);
                    }
                    // Optional: show local toast if it's a completion
                    if (data.status === 'Completed') {
                        toast.success('Your traffic report has been marked as Completed!', { icon: '✅' });
                    } else if (data.status === 'In Progress') {
                        toast.loading('Traffic team is reviewing your report...', { icon: '🚦' });
                    }
                }
            });
            return () => socket.off('reportUpdated');
        }
    }, [socket]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.image) {
            toast.error('Photo is required');
            return;
        }
        try {
            console.log(`Submitting Traffic report in area: ${user.area}`);
            const reportData = { ...formData, area: user.area };
            await axios.post('http://localhost:5000/api/traffic', reportData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Report submitted successfully');
            setFormData({ area: '', description: '', congestionLevel: 'Low', image: '' });
            fetchReports();
        } catch (error) {
            toast.error('Failed to submit report');
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-white">
            {user.role !== 'Admin' && (
                <div className="lg:col-span-1">
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card">
                        <h2 className="text-xl font-bold mb-6">Report Traffic Issue</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="hidden">
                                <label className="block text-sm text-slate-400 mb-1">Area / Road Name</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                    value={user.area}
                                    readOnly
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Congestion Level</label>
                                <select
                                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                    value={formData.congestionLevel}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, congestionLevel: e.target.value }))}
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Description</label>
                                <textarea
                                    required
                                    className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 h-24 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                    value={formData.description}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                                ></textarea>
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Upload Photo <span className="text-red-500">*</span></label>
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-600 border-dashed rounded-lg relative overflow-hidden group">
                                    <input 
                                        type="file" 
                                        accept="image/jpeg, image/png" 
                                        onChange={handleImageUpload}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                        required
                                    />
                                    <div className="space-y-1 text-center z-10">
                                        <HiOutlineUpload className="mx-auto h-8 w-8 text-slate-400 group-hover:text-blue-500 transition-colors" />
                                        <div className="text-sm text-slate-400">
                                            <span className="font-medium text-blue-500">Upload a file</span> or drag and drop
                                        </div>
                                    </div>
                                    {formData.image && (
                                        <div className="absolute inset-0 z-0 bg-slate-900/50">
                                            <img src={formData.image} alt="Preview" className="w-full h-full object-contain opacity-80" />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <button type="submit" className="btn-primary w-full py-3">Submit Report</button>
                        </form>
                    </motion.div>
                </div>
            )}

            <div className={`${user.role === 'Admin' ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card h-full">
                    <h2 className="text-xl font-bold mb-6 flex items-center">
                        Recent Traffic Reports
                        <span className="ml-3 px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded-full">{reports.length}</span>
                    </h2>

                    <div className="space-y-4 max-h-[600px] overflow-y-auto pr-4">
                        {reports.map((report) => (
                            <div key={report._id} className="p-4 rounded-xl bg-slate-700/30 border border-white/5 flex justify-between items-start hover:bg-white/5 transition-all">
                                <div>
                                    <div className="flex items-center space-x-2">
                                        <h4 className="font-semibold text-slate-100">{report.area}</h4>
                                        {report.isHighRisk && (
                                            <span className="flex items-center text-rose-400 text-xs font-bold px-2 py-0.5 bg-rose-500/10 rounded-full">
                                                <HiOutlineExclamationCircle className="mr-1" /> HIGH RISK
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-slate-400 mt-1">{report.description}</p>
                                    <div className="flex items-center space-x-4 mt-3 text-xs text-slate-500">
                                        <span>By: {report.userId?.name}</span>
                                        <span>{new Date(report.createdAt).toLocaleString()}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${report.congestionLevel === 'High' ? 'bg-red-500/20 text-red-400' :
                                        report.congestionLevel === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                                            'bg-green-500/20 text-green-400'
                                        }`}>
                                        {report.congestionLevel} Congestion
                                    </span>
                                    <div className="mt-2">
                                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 w-fit ${report.status === 'Completed'
                                            ? 'bg-green-500/20 text-green-400 border border-green-500/20'
                                            : report.status === 'In Progress'
                                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20 shadow-[0_0_10px_rgba(251,191,36,0.1)]'
                                                : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                                            }`}>
                                            {report.status === 'In Progress' && <HiRefresh className="animate-spin" size={10} />}
                                            {report.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default Traffic;
