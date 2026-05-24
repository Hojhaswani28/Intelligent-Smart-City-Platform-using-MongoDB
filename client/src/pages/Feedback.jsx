import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiStar } from 'react-icons/hi';

const Feedback = () => {
    const [feedbacks, setFeedbacks] = useState([]);
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        serviceType: 'Smart Traffic',
        rating: 5,
        comment: ''
    });

    const fetchFeedbacks = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/feedback', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setFeedbacks(data);
        } catch (error) {
            toast.error('Failed to fetch feedback');
        }
    };

    useEffect(() => {
        fetchFeedbacks();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/feedback', formData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Thank you for your feedback!');
            setFormData({ serviceType: 'Smart Traffic', rating: 5, comment: '' });
            fetchFeedbacks();
        } catch (error) {
            toast.error('Failed to submit');
        }
    };

    return (
        <div className={`grid grid-cols-1 ${user?.role !== 'Admin' ? 'lg:grid-cols-3' : ''} gap-8 text-white animate-fade-in`}>
            {user?.role !== 'Admin' && (
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card h-fit">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <HiStar className="text-amber-400" /> Rate Our Services
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Service Category</label>
                            <select
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500"
                                value={formData.serviceType}
                                onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                            >
                                <option value="Smart Traffic">Smart Traffic</option>
                                <option value="Waste Management">Waste Management</option>
                                <option value="Utilities">Utilities</option>
                                <option value="Public Safety">Public Safety</option>
                                <option value="Admin Announcements">Admin Announcements</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Rating</label>
                            <div className="flex space-x-2">
                                {[1, 2, 3, 4, 5].map(num => (
                                    <button
                                        key={num}
                                        type="button"
                                        className={`p-1 rounded-lg transition-all ${formData.rating >= num ? 'text-amber-400' : 'text-slate-600'}`}
                                        onClick={() => setFormData({ ...formData, rating: num })}
                                    >
                                        <HiStar size={32} />
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Comment</label>
                            <textarea
                                required
                                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-2 h-32 outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Tell us what you think..."
                                value={formData.comment}
                                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                            ></textarea>
                        </div>
                        <button type="submit" className="btn-primary w-full py-3 font-bold shadow-lg shadow-blue-500/20">Submit Feedback</button>
                    </form>
                </motion.div>
            )}

            <div className={`${user?.role !== 'Admin' ? 'lg:col-span-2' : 'lg:col-span-3'} glass-card`}>
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <HiStar className="text-blue-400" /> Recent Citizen Feedback
                </h2>
                <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                    {feedbacks.length > 0 ? feedbacks.map((item) => (
                        <div key={item._id} className="p-4 rounded-xl bg-slate-700/30 border border-white border-opacity-5 hover:bg-white/5 transition-colors">
                            <div className="flex justify-between items-center mb-2">
                                <span className="font-bold text-blue-400">{item.serviceType}</span>
                                <div className="flex text-amber-400">
                                    {[...Array(item.rating)].map((_, i) => <HiStar key={i} size={14} />)}
                                </div>
                            </div>
                            <p className="text-sm text-slate-400 italic">"{item.comment}"</p>
                            <div className="flex items-center justify-between mt-3">
                                <p className="text-[10px] text-slate-500 font-medium">— {item.userId?.name || 'Anonymous User'}</p>
                                <p className="text-[10px] text-slate-500 font-mono opacity-60">{new Date(item.createdAt).toLocaleString()}</p>
                            </div>
                        </div>
                    )) : (
                        <div className="py-20 text-center text-slate-500 italic">No feedback entries found yet.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Feedback;
