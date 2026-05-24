import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    HiOutlineBell, 
    HiOutlineUserCircle, 
    HiLogout, 
    HiOutlineClock,
    HiOutlineChevronRight
} from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

const Navbar = () => {
    const { user, logout } = useAuth();
    const socket = useSocket();
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const dropdownRef = useRef(null);

    const fetchNotifications = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/notifications', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setNotifications(data);
        } catch (error) {
            console.error('Failed to fetch notifications');
        }
    };

    const markAsRead = async () => {
        try {
            await axios.put('http://localhost:5000/api/notifications/read', {}, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
        } catch (error) {
            console.error('Failed to mark read');
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('newNotification', () => {
                fetchNotifications();
                toast('New update in your Smart City panel!', { icon: '🔔' });
            });
            return () => socket.off('newNotification');
        }
    }, [socket]);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const handleToggleNotifications = () => {
        if (!showNotifications && unreadCount > 0) {
            markAsRead();
        }
        setShowNotifications(!showNotifications);
    };

    return (
        <header className="h-20 glass border-b border-white border-opacity-10 flex items-center justify-between px-8 sticky top-0 z-40">
            <div>
                <h2 className="text-xl font-semibold text-white">Welcome back, {user?.name}</h2>
                <p className="text-sm text-slate-400">Monitoring {user?.area} Smart Infrastructure</p>
            </div>

            <div className="flex items-center space-x-6 relative">
                {/* Notification Bell */}
                <div className="relative" ref={dropdownRef}>
                    <button 
                        onClick={handleToggleNotifications}
                        className={`relative p-2 rounded-full transition-all duration-200 ${showNotifications ? 'bg-blue-600/20 text-blue-400' : 'hover:bg-white/10 text-slate-300'}`}
                    >
                        <HiOutlineBell size={24} />
                        {unreadCount > 0 && (
                            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-900 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></span>
                        )}
                    </button>

                    <AnimatePresence>
                        {showNotifications && (
                            <motion.div
                                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                                animate={{ opacity: 1, y: 5, scale: 1 }}
                                exit={{ opacity: 0, y: 15, scale: 0.95 }}
                                className="absolute right-0 mt-2 w-80 glass-card p-0 overflow-hidden shadow-2xl border border-white/10 z-50 rounded-2xl"
                            >
                                <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                                    <h3 className="font-bold text-sm">Notifications</h3>
                                    <span className="text-[10px] bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded-full uppercase font-bold tracking-wider">
                                        Latest
                                    </span>
                                </div>

                                <div className="max-h-[350px] overflow-y-auto custom-scrollbar">
                                    {notifications.length > 0 ? (
                                        notifications.map((notif) => (
                                            <div 
                                                key={notif._id} 
                                                className={`p-4 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors cursor-pointer group ${!notif.isRead ? 'bg-blue-500/5' : ''}`}
                                            >
                                                <div className="flex justify-between items-start gap-2">
                                                    <h4 className="text-xs font-bold text-blue-400">{notif.title}</h4>
                                                    <span className="text-[9px] text-slate-500 flex items-center gap-1 shrink-0">
                                                        <HiOutlineClock />
                                                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{notif.message}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-10 text-center text-slate-500 flex flex-col items-center gap-3">
                                            <HiOutlineBell size={40} className="opacity-20" />
                                            <p className="text-xs italic">All caught up! No notifications.</p>
                                        </div>
                                    )}
                                </div>
                                <div className="p-3 text-center bg-white/5 border-t border-white/5">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-blue-400 cursor-default transition-colors">
                                        End of Updates
                                    </p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="flex items-center space-x-3 pl-4 border-l border-white border-opacity-10">
                    <div className="text-right hidden md:block">
                        <p className="text-sm font-bold text-blue-900 drop-shadow-md">{user?.name}</p>
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{user?.role}</p>
                    </div>
                    
                    {/* Animated Name Initial Avatar */}
                    <motion.div 
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/30 border border-white/20"
                    >
                        {user?.name?.charAt(0).toUpperCase()}
                    </motion.div>

                    <button
                        onClick={logout}
                        className="p-2 hover:bg-red-500 hover:bg-opacity-10 text-red-400 rounded-full transition-colors"
                        title="Logout"
                    >
                        <HiLogout size={20} />
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
