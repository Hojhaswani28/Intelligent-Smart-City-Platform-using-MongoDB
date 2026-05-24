import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import {
    HiOutlineCalendar,
    HiOutlineLocationMarker,
    HiOutlineClock,
    HiOutlineChatAlt2,
    HiOutlineFire,
    HiOutlinePlusCircle,
    HiRefresh,
    HiOutlineGlobeAlt,
    HiOutlineUserCircle,
    HiOutlineLightningBolt
} from 'react-icons/hi';

const Community = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const [events, setEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [showAddEvent, setShowAddEvent] = useState(false);
    const [isAdminGlobal, setIsAdminGlobal] = useState(false);
    const [globalComments, setGlobalComments] = useState([]);
    const chatEndRef = useRef(null);

    const [eventForm, setEventForm] = useState({
        title: '',
        description: '',
        date: '',
        time: '',
        location: '',
        category: 'Workshop',
        priority: 'Medium'
    });

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchEvents = async () => {
        try {
            console.log('Fetching events from http://localhost:5000/api/events...');
            const { data } = await axios.get('http://localhost:5000/api/events', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            console.log('Events fetched successfully:', data);
            setEvents(data);
        } catch (error) {
            console.error('Events load error:', error);
            toast.error(`Events Load Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const fetchComments = async (eventId) => {
        try {
            const { data } = await axios.get(`http://localhost:5000/api/events/${eventId}/comments`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setComments(data);
            scrollToBottom();
        } catch (error) {
            console.error('Comments load error:', error);
            toast.error(`Comments Load Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    useEffect(() => {
        if (user) fetchEvents();
    }, [user]);

    useEffect(() => {
        if (user && selectedEvent && !isAdminGlobal) fetchComments(selectedEvent._id);
    }, [user, selectedEvent, isAdminGlobal]);

    useEffect(() => {
        scrollToBottom();
    }, [comments, globalComments]);

    useEffect(() => {
        if (socket) {
            socket.on('newEvent', (data) => {
                // Relaxed filtering: Allow all users to see all events in real-time
                setEvents(prev => [data, ...prev]);
                toast.success(`🎉 New Event: ${data.title}!`, {
                    position: 'top-right',
                    style: { background: '#1e293b', color: '#fff', border: '1px solid #3b82f6' }
                });
            });

            socket.on('newComment', (data) => {
                if (selectedEvent && data.eventId === selectedEvent._id) {
                    setComments(prev => [...prev, data]);
                }
            });

            socket.on('globalComment', (data) => {
                if (user.role === 'Admin') {
                    setGlobalComments(prev => [...prev, data]);
                }
            });

            return () => {
                socket.off('newEvent');
                socket.off('newComment');
                socket.off('globalComment');
            };
        }
    }, [socket, user, selectedEvent]);

    const handleAddEvent = async (e) => {
        e.preventDefault();
        try {
            const { data } = await axios.post('http://localhost:5000/api/events', eventForm, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Event scheduled successfully!', { icon: '🚀' });
            setShowAddEvent(false);
            setEvents(prev => [data, ...prev]);
            setEventForm({ title: '', description: '', date: '', time: '', location: '', category: 'Workshop', priority: 'Medium' });
        } catch (error) {
            console.error('Event creation error:', error);
            toast.error(`Scheduling Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const handlePostComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || !selectedEvent) return;
        try {
            await axios.post(`http://localhost:5000/api/events/${selectedEvent._id}/comments`, { text: newComment }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setNewComment('');
        } catch (error) {
            toast.error('Failed to post comment');
        }
    };

    return (
        <div className="min-h-screen space-y-8 animate-fade-in text-white pb-20">
            {/* Premium Header */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900/80 via-blue-900/80 to-purple-900/80 p-8 border border-white/10 shadow-2xl">
                <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
                    <HiOutlineGlobeAlt size={120} />
                </div>
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div>
                        <motion.h1
                            initial={{ y: -20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            className="text-4xl font-extrabold bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent italic"
                        >
                            Community Pulse
                        </motion.h1>
                        <p className="text-slate-300 font-medium">Connecting the heart of {user.area} area</p>
                    </div>
                    <div className="flex gap-4">
                        {user.role === 'Admin' && (
                            <>
                                <button
                                    onClick={() => { setIsAdminGlobal(!isAdminGlobal); setSelectedEvent(null); }}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all ${isAdminGlobal ? 'bg-amber-500 text-slate-900' : 'bg-slate-800 text-amber-500 border border-amber-500/30 font-bold hover:bg-amber-500/10'}`}
                                >
                                    <HiOutlineGlobeAlt size={20} />
                                    {isAdminGlobal ? 'Back to Events' : 'Global Discourse View'}
                                </button>
                                <button
                                    onClick={() => setShowAddEvent(!showAddEvent)}
                                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all"
                                >
                                    <HiOutlinePlusCircle size={20} />
                                    Schedule Event
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Event Setup Form (Admin) */}
            <AnimatePresence>
                {showAddEvent && (
                    <motion.div
                        initial={{ height: 0, opacity: 0, y: -20 }}
                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                        exit={{ height: 0, opacity: 0, y: -20 }}
                        className="overflow-hidden"
                    >
                        <form onSubmit={handleAddEvent} className="glass-card grid grid-cols-1 md:grid-cols-2 gap-8 p-8 border-t-4 border-blue-500">
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-xs font-bold text-blue-400 mb-2 uppercase tracking-widest">Event Master Title</label>
                                    <input
                                        type="text" required className="w-full bg-slate-800/80 border border-white/10 rounded-xl p-4 outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder:text-slate-600"
                                        placeholder="e.g., Annual Tech Summit"
                                        value={eventForm.title} onChange={e => setEventForm({ ...eventForm, title: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-blue-400 mb-2 uppercase tracking-widest">Description & Goals</label>
                                    <textarea
                                        required className="w-full bg-slate-800/80 border border-white/10 rounded-xl p-4 h-32 outline-none focus:ring-2 focus:ring-blue-500 text-white"
                                        placeholder="Tell the citizens what's coming..."
                                        value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-5">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-blue-400 mb-2 uppercase tracking-widest">Date</label>
                                        <input type="date" required className="w-full bg-slate-800/80 border border-white/10 rounded-xl p-4 text-white" value={eventForm.date} onChange={e => setEventForm({ ...eventForm, date: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-blue-400 mb-2 uppercase tracking-widest">Time</label>
                                        <input type="time" required className="w-full bg-slate-800/80 border border-white/10 rounded-xl p-4 text-white" value={eventForm.time} onChange={e => setEventForm({ ...eventForm, time: e.target.value })} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-blue-400 mb-2 uppercase tracking-widest">Physical Location</label>
                                    <input type="text" required className="w-full bg-slate-800/80 border border-white/10 rounded-xl p-4 text-white" placeholder="Main Square" value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <select className="bg-slate-800/80 border border-white/10 rounded-xl p-4 text-white" value={eventForm.category} onChange={e => setEventForm({ ...eventForm, category: e.target.value })}>
                                        <option value="Workshop">Workshop</option>
                                        <option value="Festival">Festival</option>
                                        <option value="Sports">Sports</option>
                                        <option value="Other">Other</option>
                                    </select>
                                    <select className="bg-slate-800/80 border border-white/10 rounded-xl p-4 text-white" value={eventForm.priority} onChange={e => setEventForm({ ...eventForm, priority: e.target.value })}>
                                        <option value="Low">Low Priority</option>
                                        <option value="Medium">Medium Priority</option>
                                        <option value="High">High Priority</option>
                                    </select>
                                </div>
                                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 py-4 rounded-xl font-black uppercase tracking-widest shadow-xl shadow-blue-900/40 transform transition hover:-translate-y-1">Launch Event</button>
                            </div>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <AnimatePresence mode="popLayout">
                            {events.length > 0 ? (
                                events.map((event, index) => (
                                    <motion.div
                                        key={event._id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        transition={{ duration: 0.4, delay: index * 0.05 }}
                                        onClick={() => { setSelectedEvent(event); setIsAdminGlobal(false); }}
                                        className={`relative group glass-card p-6 cursor-pointer border-t-2 transition-all duration-300 hover:shadow-blue-500/10 hover:shadow-2xl ${selectedEvent?._id === event._id ? 'border-blue-500 bg-white/5 shadow-2xl scale-[1.02]' : 'border-transparent hover:border-white/20'}`}
                                    >
                                        <div className="flex justify-between items-start mb-6">
                                            <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg ${event.category === 'Festival' ? 'bg-purple-500 text-white' :
                                                event.category === 'Workshop' ? 'bg-blue-500 text-white' :
                                                    'bg-emerald-500 text-white'
                                                }`}>
                                                {event.category}
                                            </div>
                                            {event.priority === 'High' && (
                                                <div className="text-rose-500 flex items-center gap-1.5 text-[10px] font-black animate-pulse bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20">
                                                    <HiOutlineFire /> TRENDING
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-2xl font-black text-white mb-3 tracking-tight group-hover:text-blue-400 transition-colors uppercase">{event.title}</h3>
                                        <p className="text-sm text-slate-400 mb-6 leading-relaxed line-clamp-3">{event.description}</p>

                                        <div className="grid grid-cols-2 gap-4 mb-6">
                                            <div className="flex items-center gap-3 text-xs text-slate-400 bg-white/5 p-3 rounded-xl border border-white/5">
                                                <HiOutlineCalendar className="text-blue-500" size={16} />
                                                <span>{new Date(event.date).toLocaleDateString()}</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-slate-400 bg-white/5 p-3 rounded-xl border border-white/5">
                                                <HiOutlineClock className="text-blue-500" size={16} />
                                                <span>{event.time}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 text-xs text-slate-400 mb-6">
                                            <HiOutlineLocationMarker className="text-rose-400" size={18} />
                                            <span className="font-bold">{event.location}</span>
                                        </div>

                                        <div className="pt-6 border-t border-white/10 flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-black shadow-lg">
                                                    {event.creator?.name?.slice(0, 2).toUpperCase() || 'AD'}
                                                </div>
                                                <span>By {event.creator?.name || 'Administrator'}</span>
                                            </div>
                                            <span className="flex items-center gap-2 text-blue-400 group-hover:translate-x-1 transition-transform">
                                                Discuss <HiOutlineChatAlt2 size={16} />
                                            </span>
                                        </div>
                                    </motion.div>
                                ))
                            ) : (
                                <div className="col-span-2 glass-card p-20 text-center space-y-4 opacity-50">
                                    <HiOutlineCalendar size={60} className="mx-auto text-slate-500" />
                                    <p className="font-bold uppercase tracking-widest text-sm">No events scheduled in your city yet.</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Right Side - Discussions Panel */}
                <div className="sticky top-8 space-y-6">
                    <div className="glass-card flex flex-col h-[750px] overflow-hidden border-t-4 border-indigo-500 bg-slate-900/60 shadow-2xl">
                        <div className="p-6 border-b border-white/10 bg-slate-800/40 backdrop-blur-md flex justify-between items-center">
                            <h3 className="text-xl font-black flex items-center gap-3 text-indigo-400">
                                {isAdminGlobal ? <HiOutlineGlobeAlt className="animate-spin-slow" /> : <HiOutlineChatAlt2 />}
                                {isAdminGlobal ? 'City-Wide Discord' : 'Event Discussion'}
                            </h3>
                            {isAdminGlobal && (
                                <span className="bg-amber-500/20 text-amber-500 px-3 py-1 rounded-full text-[10px] font-black border border-amber-500/30 animate-pulse">ADMIN LIVE</span>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                            {!isAdminGlobal && !selectedEvent ? (
                                <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-30">
                                    <HiOutlineChatAlt2 size={80} className="text-slate-600" />
                                    <p className="text-sm font-bold max-w-[200px] uppercase tracking-[0.2em]">Select an event to join the local pulse</p>
                                </div>
                            ) : (
                                <>
                                    {(isAdminGlobal ? globalComments : comments).map((comment, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className={`flex flex-col ${comment.userId === user?._id ? 'items-end' : 'items-start'}`}
                                        >
                                            <div className={`max-w-[85%] p-4 rounded-2xl relative shadow-xl overflow-hidden ${comment.userId === user?._id
                                                ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-tr-none'
                                                : 'bg-slate-800 border border-white/10 rounded-tl-none'
                                                }`}>
                                                <div className="flex justify-between items-center mb-2 gap-4">
                                                    <span className={`text-[9px] font-black uppercase tracking-tighter ${comment.userId === user?._id ? 'text-blue-100' : 'text-indigo-400'}`}>
                                                        {comment.userName} {isAdminGlobal && <span className="text-slate-500">@ {comment.eventTitle}</span>}
                                                    </span>
                                                    <span className="text-[8px] opacity-40 font-mono italic">{new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                                <p className="text-sm leading-relaxed whitespace-pre-wrap">{comment.text}</p>
                                            </div>
                                        </motion.div>
                                    ))}
                                    <div ref={chatEndRef} />
                                </>
                            )}
                        </div>

                        {!isAdminGlobal && selectedEvent && (
                            <form onSubmit={handlePostComment} className="p-6 bg-slate-800/40 border-t border-white/10 backdrop-blur-md">
                                <div className="relative group">
                                    <input
                                        type="text"
                                        placeholder={`Message #${selectedEvent.title.toLowerCase().replace(/\s/g, '')}...`}
                                        className="w-full bg-slate-900 border border-white/10 rounded-2xl p-5 pr-14 outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm shadow-inner placeholder:text-slate-600"
                                        value={newComment}
                                        onChange={e => setNewComment(e.target.value)}
                                    />
                                    <button
                                        type="submit"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-500 hover:scale-105 active:scale-95 transition-all shadow-lg"
                                    >
                                        <HiOutlineLightningBolt size={20} />
                                    </button>
                                </div>
                            </form>
                        )}

                        {isAdminGlobal && (
                            <div className="p-6 bg-slate-900 font-mono text-[9px] text-slate-500 text-center border-t border-white/10 italic">
                                [ GLOBAL MODE ] All city discourse is being mirrored to this console.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Community;
