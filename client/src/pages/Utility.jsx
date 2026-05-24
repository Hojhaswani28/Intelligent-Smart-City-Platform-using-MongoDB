import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiRefresh, HiOutlineUpload } from 'react-icons/hi';

const Utility = () => {
    const [reports, setReports] = useState([]);
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        type: 'Electricity',
        area: '',
        issueType: '',
        description: '',
        duration: ''
    });

    const fetchReports = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/utility', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setReports(data);
        } catch (error) {
            toast.error('Failed to fetch reports');
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const reportData = { ...formData, area: user.area };
            await axios.post('http://localhost:5000/api/utility', reportData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Outage reported');
            setFormData({ ...formData, area: '', issueType: '', description: '', duration: '' });
            fetchReports();
        } catch (error) {
            toast.error('Failed to submit report');
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-white">
            {user.role !== 'Admin' && (
                <div className="glass-card h-fit">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <HiOutlineUpload className="text-blue-500" />
                        Report Utility Outage
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="flex space-x-4">
                            <button
                                type="button"
                                className={`flex-1 py-2 rounded-lg transition-all ${formData.type === 'Electricity' ? 'bg-amber-500 text-white' : 'bg-slate-700 text-slate-400'}`}
                                onClick={() => setFormData((prev) => ({ ...prev, type: 'Electricity' }))}
                            >
                                Electricity
                            </button>
                            <button
                                type="button"
                                className={`flex-1 py-2 rounded-lg transition-all ${formData.type === 'Water' ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-400'}`}
                                onClick={() => setFormData((prev) => ({ ...prev, type: 'Water' }))}
                            >
                                Water
                            </button>
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Issue Type</label>
                            <input
                                type="text"
                                required
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                placeholder="e.g. Fuse blown, Pipe burst"
                                value={formData.issueType}
                                onChange={(e) => setFormData((prev) => ({ ...prev, issueType: e.target.value }))}
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Description</label>
                            <textarea
                                required
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-3 h-32 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                value={formData.description}
                                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                            ></textarea>
                        </div>
                        <button type="submit" className="btn-primary w-full py-4 text-lg font-bold">
                            Report Now
                        </button>
                    </form>
                </div>
            )}

            <div className={`${user.role === 'Admin' ? 'lg:col-span-3' : 'lg:col-span-2'} glass-card`}>
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <HiRefresh className="text-blue-500" />
                        Live Status Monitor
                    </h2>
                </div>

                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                    {reports.map((report) => (
                        <div key={report._id} className="p-4 rounded-xl bg-slate-700/30 border border-white/5 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center space-x-4">
                                <div className={`p-3 rounded-full ${report.type === 'Electricity' ? 'bg-amber-500' : 'bg-blue-500'}/20`}>
                                    <div className={`w-3 h-3 rounded-full ${report.status === 'Completed' ? 'bg-green-500' : 'animate-pulse bg-red-500'}`}></div>
                                </div>
                                <div>
                                    <h4 className="font-bold">{report.type} Outage: {report.area}</h4>
                                    <p className="text-sm text-slate-400">{report.issueType}</p>
                                </div>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${report.status === 'Completed' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                {report.status}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Utility;
