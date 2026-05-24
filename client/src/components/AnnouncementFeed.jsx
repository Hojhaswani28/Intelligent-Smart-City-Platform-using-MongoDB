import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { HiOutlineBell, HiOutlineSpeakerphone } from 'react-icons/hi';

const AnnouncementFeed = () => {
    const { user } = useAuth();
    const [announcements, setAnnouncements] = useState([]);

    useEffect(() => {
        const fetchAnnouncements = async () => {
            try {
                const { data } = await axios.get('http://localhost:5000/api/announcements', {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                setAnnouncements(data);
            } catch (error) {
                console.error('Failed to fetch announcements');
            }
        };
        fetchAnnouncements();
    }, [user.token]);

    return (
        <div className="glass-card h-full">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-white">
                <HiOutlineSpeakerphone className="text-blue-500" />
                City Announcements
            </h3>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                <AnimatePresence>
                    {announcements.length === 0 ? (
                        <p className="text-slate-500 italic text-sm text-center py-8">No current announcements</p>
                    ) : (
                        announcements.map((item, index) => (
                            <motion.div
                                key={item._id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`p-4 rounded-xl border-l-4 transition-all hover:bg-white/5 ${item.priority === 'High' ? 'border-red-500 bg-red-500/5' :
                                        item.priority === 'Medium' ? 'border-amber-500 bg-amber-500/5' :
                                            'border-blue-500 bg-blue-500/5'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h4 className="font-bold text-white text-sm">{item.title}</h4>
                                    <span className="text-[10px] text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-xs text-slate-400 line-clamp-2">{item.content}</p>
                                {item.priority === 'High' && (
                                    <div className="mt-2 flex items-center gap-1 text-[10px] text-red-400 font-bold uppercase tracking-wider">
                                        <HiOutlineBell className="animate-bounce" />
                                        Urgent
                                    </div>
                                )}
                            </motion.div>
                        ))
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default AnnouncementFeed;
