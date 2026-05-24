import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiRefresh, HiOutlineUpload } from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';

const Waste = () => {
    const [reports, setReports] = useState([]);
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        wardNumber: '',
        area: '',
        description: '',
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
            const { data } = await axios.get('http://localhost:5000/api/waste', {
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
                toast.success(`Waste cleanup status: ${data.status}`);
                if (data.module === 'Waste') {
                    if (data.status === 'Completed') {
                        toast.success('Waste complaint resolved!', { icon: '🧹' });
                    } else if (data.status === 'In Progress') {
                        toast.loading('Waste collection is being scheduled...', { icon: '🚛' });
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
            console.log(`Submitting Waste report in area: ${user.area}`);
            const reportData = { ...formData, area: user.area };
            await axios.post('http://localhost:5000/api/waste', reportData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Complaint submitted');
            setFormData({ wardNumber: '', area: '', description: '', image: '' });
            fetchReports();
        } catch (error) {
            const message = error.response?.data?.message || 'Failed to submit';
            toast.error(message);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-white">
            {user.role !== 'Admin' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card">
                    <h2 className="text-xl font-bold mb-6">Waste Management Complaint</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Ward Number</label>
                            <input
                                type="text" required
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                value={formData.wardNumber}
                                onChange={(e) => setFormData((prev) => ({ ...prev, wardNumber: e.target.value }))}
                            />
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
                        <button type="submit" className="btn-primary w-full py-3">Report Issue</button>
                    </form>
                </motion.div>
            )}

            <div className={`${user.role === 'Admin' ? 'lg:col-span-3' : 'lg:col-span-2'} glass-card`}>
                <h2 className="text-xl font-bold mb-6">Active Waste Complaints</h2>
                <div className="space-y-4">
                    {reports.map((report) => (
                        <div key={report._id} className="p-4 rounded-xl bg-slate-700/30 border border-white/5 hover:bg-white/5 transition-all">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h4 className="font-semibold">{report.area} (Ward {report.wardNumber})</h4>
                                    <p className="text-sm text-slate-400 mt-1">{report.description}</p>
                                </div>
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
                            {report.isRiskZone && <div className="mt-2 text-rose-400 text-xs font-bold px-2 py-1 bg-rose-500/10 rounded w-fit">🚩 RISK ZONE</div>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Waste;
