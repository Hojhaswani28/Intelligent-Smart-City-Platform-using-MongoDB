import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { 
    HiOutlineCalendar, 
    HiOutlineClock, 
    HiOutlineLocationMarker, 
    HiOutlinePhone, 
    HiOutlineClipboardList,
    HiOutlineCheckCircle,
    HiOutlineRefresh,
    HiOutlineXCircle,
    HiOutlineStar,
    HiOutlinePhotograph,
    HiOutlinePencil,
    HiOutlineShieldCheck
} from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';

const ServiceBooking = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [formData, setFormData] = useState({
        serviceType: 'Electrician',
        description: '',
        preferredDate: '',
        preferredTimeSlot: '09:00 AM - 11:00 AM',
        address: '',
        phone: '',
        priority: 'Normal',
        problemImage: ''
    });
    
    const [rescheduleData, setRescheduleData] = useState({ date: '', slot: '09:00 AM - 11:00 AM' });
    const [ratingData, setRatingData] = useState({ rating: 5, feedback: '' });
    const [activeBooking, setActiveBooking] = useState(null);
    const [showReschedule, setShowReschedule] = useState(false);
    const [showRating, setShowRating] = useState(false);

    const timeSlots = [
        "09:00 AM - 11:00 AM",
        "11:00 AM - 01:00 PM",
        "01:00 PM - 03:00 PM",
        "03:00 PM - 05:00 PM"
    ];

    const fetchMyBookings = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/bookings', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setBookings(data);
        } catch (error) {
            console.error('Failed to fetch bookings', error);
        }
    };

    useEffect(() => {
        fetchMyBookings();
        if (socket) {
            socket.on('bookingUpdated', () => fetchMyBookings());
            return () => socket.off('bookingUpdated');
        }
    }, [socket]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Date validation
        const selectedDate = new Date(formData.preferredDate);
        const today = new Date();
        today.setHours(0,0,0,0);
        if (selectedDate < today) {
            return toast.error('Cannot book for past dates');
        }

        setLoading(true);
        try {
            await axios.post('http://localhost:5000/api/bookings', formData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Service Appointment Requested!');
            setFormData({
                serviceType: 'Electrician',
                description: '',
                preferredDate: '',
                preferredTimeSlot: '09:00 AM - 11:00 AM',
                address: '',
                phone: ''
            });
            fetchMyBookings();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Booking failed');
        } finally {
            setLoading(false);
        }
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                return toast.error("Image size should be less than 2MB");
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setFormData({ ...formData, problemImage: reader.result });
                toast.success("Image uploaded successfully!");
            };
        }
    };

    const handleReschedule = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`http://localhost:5000/api/bookings/${activeBooking._id}/reschedule`, {
                preferredDate: rescheduleData.date,
                preferredTimeSlot: rescheduleData.slot
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Rescheduled successfully!');
            setShowReschedule(false);
            fetchMyBookings();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Reschedule failed');
        }
    };

    const handleRate = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`http://localhost:5000/api/bookings/${activeBooking._id}/rate`, ratingData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Thank you for your feedback!');
            setShowRating(false);
            fetchMyBookings();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Rating failed');
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completed': return <HiOutlineCheckCircle className="text-green-500" />;
            case 'In Progress': return <HiOutlineRefresh className="text-orange-500 animate-spin-slow" />;
            case 'On the Way': return <HiOutlineRefresh className="text-purple-400 animate-spin-slow" />;
            case 'Approved': return <HiOutlineCheckCircle className="text-blue-500" />;
            case 'Pending': return <HiOutlineClock className="text-yellow-500" />;
            case 'Reschedule Requested': return <HiOutlineClock className="text-amber-400 animate-pulse" />;
            case 'Rescheduled': return <HiOutlineCheckCircle className="text-emerald-400" />;
            case 'Rejected': return <HiOutlineXCircle className="text-red-500" />;
            default: return <HiOutlineClock className="text-blue-500" />;
        }
    };

    const getStatusStyles = (status) => {
        switch (status) {
            case 'Completed': return 'bg-green-500/10 text-green-400 border-green-500/20';
            case 'In Progress': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
            case 'On the Way': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
            case 'Approved': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
            case 'Pending': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30';
            case 'Reschedule Requested': return 'bg-amber-500/10 text-amber-500 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]';
            case 'Rescheduled': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
            case 'Rejected': return 'bg-red-500/10 text-red-400 border-red-500/20';
            default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-fade-in text-white pb-10">
            <header className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                    Service Booking & Appointments
                </h1>
                <p className="text-slate-400">Book professional maintenance services for your home or office.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Booking Form */}
                <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="lg:col-span-1 glass-card h-fit sticky top-8"
                >
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <HiOutlineCalendar className="text-blue-500" /> New Appointment
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Service Required</label>
                            <select 
                                className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                                value={formData.serviceType}
                                onChange={(e) => setFormData({...formData, serviceType: e.target.value})}
                            >
                                <option value="Electrician">Electrician</option>
                                <option value="Water Services">Water Maintenance</option>
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Date</label>
                                <input 
                                    type="date" required
                                    className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 outline-none text-sm focus:ring-2 focus:ring-blue-500"
                                    value={formData.preferredDate}
                                    onChange={(e) => setFormData({...formData, preferredDate: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-slate-400 mb-1">Time Slot</label>
                                <select 
                                    className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 outline-none text-sm focus:ring-2 focus:ring-blue-500"
                                    value={formData.preferredTimeSlot}
                                    onChange={(e) => setFormData({...formData, preferredTimeSlot: e.target.value})}
                                >
                                    {timeSlots.map(slot => <option key={slot} value={slot}>{slot}</option>)}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm text-slate-400 mb-2">Booking Priority</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setFormData({...formData, priority: 'Normal'})}
                                    className={`p-3 rounded-xl border text-sm transition-all ${formData.priority === 'Normal' ? 'bg-blue-600/20 border-blue-500 text-blue-400 font-bold' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10'}`}
                                >
                                    Normal
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => setFormData({...formData, priority: 'Urgent'})}
                                    className={`p-3 rounded-xl border text-sm transition-all ${formData.priority === 'Urgent' ? 'bg-rose-600/20 border-rose-500 text-rose-400 font-bold shadow-[0_0_15px_rgba(244,63,94,0.2)]' : 'bg-slate-800/50 border-white/5 text-slate-400 hover:border-white/10'}`}
                                >
                                    Urgent
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Issue Description</label>
                            <textarea 
                                required
                                placeholder="Tell us what needs fixing..."
                                className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 h-24 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                            ></textarea>
                        </div>

                        <div className="relative group">
                            <label className="block text-sm text-slate-400 mb-1">Upload Problem Image</label>
                            <div className={`w-full h-32 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all ${formData.problemImage ? 'border-green-500 bg-green-500/5' : 'border-white/10 bg-slate-800/50 hover:border-blue-500/50'}`}>
                                {formData.problemImage ? (
                                    <div className="relative w-full h-full p-2">
                                        <img src={formData.problemImage} className="w-full h-full object-cover rounded-lg" alt="Preview" />
                                        <button onClick={() => setFormData({...formData, problemImage: ''})} className="absolute top-2 right-2 bg-rose-500 p-1 rounded-full text-white"><HiOutlineXCircle /></button>
                                    </div>
                                ) : (
                                    <>
                                        <HiOutlinePhotograph size={24} className="text-slate-500 group-hover:text-blue-500 mb-2" />
                                        <p className="text-[10px] text-slate-500">Tap to upload proof of issue</p>
                                        <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="relative">
                                <HiOutlineLocationMarker className="absolute left-3 top-3.5 text-slate-500" />
                                <input 
                                    type="text" required placeholder="Full Address *"
                                    className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 pl-10 outline-none text-sm focus:ring-2 focus:ring-blue-500"
                                    value={formData.address}
                                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                                />
                            </div>
                            <div className="relative">
                                <HiOutlinePhone className="absolute left-3 top-3.5 text-slate-500" />
                                <input 
                                    type="text" required placeholder="Contact Number *"
                                    className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 pl-10 outline-none text-sm focus:ring-2 focus:ring-blue-500"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                />
                            </div>
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="btn-primary w-full py-4 text-lg font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50"
                        >
                            {loading ? 'Processing...' : 'Book Appointment'}
                        </button>
                    </form>
                </motion.div>

                {/* Status Tracking */}
                <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="lg:col-span-2 glass-card"
                >
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <HiOutlineClipboardList className="text-blue-500" /> My Appointment History
                    </h2>
                    
                    <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                        {bookings.length > 0 ? (
                            bookings.map((booking) => (
                                <div key={booking._id} className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex items-start gap-4">
                                            <div className={`p-3 rounded-xl ${booking.serviceType === 'Electrician' ? 'bg-amber-500/20 text-amber-500' : 'bg-blue-500/20 text-blue-500'}`}>
                                                <HiOutlineCalendar size={24} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg">{booking.serviceType}</h3>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1">
                                                    <span className="flex items-center gap-1"><HiOutlineCalendar size={14} /> {new Date(booking.preferredDate).toLocaleDateString()}</span>
                                                    <span className="flex items-center gap-1"><HiOutlineClock size={14} /> {booking.preferredTimeSlot}</span>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border flex items-center gap-2 ${getStatusStyles(booking.status)}`}>
                                            {getStatusIcon(booking.status)}
                                            {booking.status}
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-slate-500 uppercase font-bold mb-1 tracking-tight flex items-center gap-2">
                                                Issue Details {booking.priority === 'Urgent' && <span className="bg-rose-500 text-[8px] px-1.5 py-0.5 rounded-full animate-pulse shadow-glow shadow-rose-500/50 text-white font-black uppercase">URGENT</span>}
                                            </p>
                                            <p className="text-sm text-slate-300 italic">"{booking.description}"</p>
                                            
                                            {booking.status === 'Reschedule Requested' && (
                                                <div className="mt-3 p-2 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                                                    <p className="text-[10px] text-amber-500 font-bold uppercase">Requested Schedule:</p>
                                                    <p className="text-xs text-slate-300">{new Date(booking.requestedDate).toLocaleDateString()} | {booking.requestedTimeSlot}</p>
                                                </div>
                                            )}

                                            {/* Status Progress Bar */}
                                            <div className="mt-4 flex items-center justify-between relative max-w-[300px]">
                                                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-700 -translate-y-1/2 z-0"></div>
                                                <div 
                                                    className="absolute top-1/2 left-0 h-0.5 bg-blue-500 -translate-y-1/2 z-0 transition-all duration-1000" 
                                                    style={{ 
                                                        width: (function() {
                                                            const s = booking.status;
                                                            if (s === 'Pending') return '0%';
                                                            if (['Approved', 'Reschedule Requested', 'Rescheduled'].includes(s)) return '33%';
                                                            if (['On the Way', 'In Progress'].includes(s)) return '66%';
                                                            if (s === 'Completed') return '100%';
                                                            return '0%';
                                                        })()
                                                    }}
                                                ></div>
                                                
                                                {['Pending', 'Approved', 'On the Way', 'Completed'].map((s, idx) => {
                                                    const getActiveStage = (currentStatus) => {
                                                        if (currentStatus === 'Pending') return 0;
                                                        if (['Approved', 'Reschedule Requested', 'Rescheduled'].includes(currentStatus)) return 1;
                                                        if (['On the Way', 'In Progress'].includes(currentStatus)) return 2;
                                                        if (currentStatus === 'Completed') return 3;
                                                        return -1;
                                                    };
                                                    const activeStage = getActiveStage(booking.status);
                                                    const isActive = idx <= activeStage;
                                                    return (
                                                        <div key={s} className="relative z-10 flex flex-col items-center">
                                                            <div className={`w-3 h-3 rounded-full border-2 ${isActive ? 'bg-blue-500 border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-slate-800 border-slate-700'}`}></div>
                                                            <span className={`text-[8px] mt-1 font-bold ${isActive ? 'text-blue-400' : 'text-slate-600'}`}>{s}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        
                                        <div className="space-y-3">
                                            {booking.assignedPerson && (
                                                <div className="bg-blue-500/5 p-3 rounded-xl border border-blue-500/10">
                                                    <p className="text-[10px] text-blue-400 uppercase font-bold mb-1">Expert Technician</p>
                                                    <p className="text-sm font-bold text-white flex items-center gap-2">
                                                        <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                                                        {booking.assignedPerson}
                                                    </p>
                                                    {booking.assignedPersonPhone && (
                                                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                                                            <HiOutlinePhone size={12} className="text-emerald-500" /> +91 {booking.assignedPersonPhone}
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex gap-2">
                                                {booking.problemImage && (
                                                    <div className="flex-1">
                                                        <p className="text-[9px] text-slate-500 uppercase font-bold mb-1">Before</p>
                                                        <img src={booking.problemImage} className="w-full h-16 object-cover rounded-lg border border-white/5 hover:border-blue-500/50 transition-all cursor-zoom-in" alt="Issue" onClick={() => { setActiveBooking(booking); /* Show full image somehow or just rely on this browser view which handles big base64 */ }} />
                                                    </div>
                                                )}
                                                {booking.completionImage && (
                                                    <div className="flex-1">
                                                        <p className="text-[9px] text-emerald-500 uppercase font-bold mb-1">Fixed</p>
                                                        <img src={booking.completionImage} className="w-full h-16 object-cover rounded-lg border border-emerald-500/20 hover:border-emerald-500 transition-all cursor-zoom-in shadow-lg shadow-emerald-500/10" alt="Completed" />
                                                    </div>
                                                )}
                                            </div>
                                            
                                            <div className="flex gap-2 justify-end">
                                                {(booking.status === 'Pending' || booking.status === 'Approved' || booking.status === 'Rescheduled') && (
                                                    <button 
                                                        onClick={() => { setActiveBooking(booking); setShowReschedule(true); }}
                                                        className="flex items-center gap-1 px-3 py-1.5 bg-slate-700/50 hover:bg-slate-700 text-[10px] font-bold rounded-lg transition-all border border-white/5"
                                                    >
                                                        <HiOutlinePencil size={12} /> Request Reschedule
                                                    </button>
                                                )}
                                                
                                                {booking.status === 'Completed' && booking.rating === 0 && (
                                                    <button 
                                                        onClick={() => { setActiveBooking(booking); setShowRating(true); }}
                                                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-[10px] font-bold rounded-lg shadow-lg shadow-blue-500/20 transition-all"
                                                    >
                                                        <HiOutlineStar size={12} /> Rate Service
                                                    </button>
                                                )}
                                                
                                                {booking.rating > 0 && (
                                                    <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
                                                        <div className="flex items-center text-amber-500 gap-0.5">
                                                            {[...Array(5)].map((_, i) => <HiOutlineStar key={i} size={10} className={i < booking.rating ? 'fill-current' : 'opacity-30'} />)}
                                                        </div>
                                                        <span className="text-[10px] font-bold text-amber-500 uppercase">Rated</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-20 text-center text-slate-500 flex flex-col items-center gap-4">
                                <HiOutlineCalendar size={48} className="opacity-20" />
                                <p className="italic">You haven't booked any services yet.</p>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Modals */}
            <AnimatePresence>
                {showReschedule && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card max-w-md w-full">
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><HiOutlinePencil className="text-blue-500" /> Reschedule Appointment</h3>
                            <form onSubmit={handleReschedule} className="space-y-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Select New Date</label>
                                    <input type="date" required className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 outline-none" onChange={(e) => setRescheduleData({...rescheduleData, date: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Select Time Slot</label>
                                    <select className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 outline-none" onChange={(e) => setRescheduleData({...rescheduleData, slot: e.target.value})}>
                                        {timeSlots.map(slot => <option key={slot} value={slot}>{slot}</option>)}
                                    </select>
                                </div>
                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setShowReschedule(false)} className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all">Cancel</button>
                                    <button type="submit" className="flex-1 btn-primary py-3 font-bold shadow-lg shadow-blue-500/20">Confirm</button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}

                {showRating && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card max-w-md w-full">
                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><HiOutlineShieldCheck className="text-emerald-500" /> Experience Feedback</h3>
                            <p className="text-xs text-slate-400 mb-6">How was your service for "{activeBooking?.serviceType}"?</p>
                            <form onSubmit={handleRate} className="space-y-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-2">Rating</label>
                                    <div className="flex gap-2">
                                        {[1,2,3,4,5].map(star => (
                                            <button 
                                                key={star} type="button" 
                                                onClick={() => setRatingData({...ratingData, rating: star})}
                                                className={`p-2 rounded-lg transition-all ${ratingData.rating >= star ? 'text-amber-500' : 'text-slate-600'}`}
                                            >
                                                <HiOutlineStar size={28} className={ratingData.rating >= star ? 'fill-current' : ''} />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Additional Comments</label>
                                    <textarea required className="w-full bg-slate-800/50 border border-white/10 rounded-xl p-3 h-24 outline-none" placeholder="Share your experience..." onChange={(e) => setRatingData({...ratingData, feedback: e.target.value})}></textarea>
                                </div>
                                <div className="flex gap-3 pt-4">
                                    <button type="button" onClick={() => setShowRating(false)} className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all">Later</button>
                                    <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-3 rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all">Submit Review</button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ServiceBooking;
