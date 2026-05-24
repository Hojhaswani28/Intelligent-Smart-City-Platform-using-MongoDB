import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import { 
    HiOutlinePaperAirplane, 
    HiOutlineUser, 
    HiOutlineChatBubbleLeftRight,
    HiOutlineClock
} from 'react-icons/hi2';

const Chat = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const scrollRef = useRef();

    const fetchMessages = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/chat', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setMessages(data);
            setLoading(false);
        } catch (error) {
            console.error('Chat load error:', error);
            toast.error('Failed to load message history');
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) fetchMessages();
    }, [user]);

    useEffect(() => {
        if (socket) {
            socket.on('receiveMessage', (message) => {
                // In a real multi-area app, check if message.area === user.area
                setMessages((prev) => [...prev, message]);
            });
            return () => socket.off('receiveMessage');
        }
    }, [socket]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const messageData = {
            content: newMessage,
            sender: user._id,
            senderName: user.name,
            role: user.role,
            area: user.area,
            createdAt: new Date().toISOString()
        };

        try {
            // Optimistically add to UI if needed, but we'll wait for socket/api
            await axios.post('http://localhost:5000/api/chat', { 
                content: newMessage 
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            // Emit to socket for real-time
            socket.emit('chatMessage', messageData);
            
            setNewMessage('');
        } catch (error) {
            toast.error('Failed to send message');
        }
    };

    return (
        <div className="h-[calc(100vh-120px)] flex flex-col space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <HiOutlineChatBubbleLeftRight className="text-blue-500" />
                        City Support Chat
                    </h1>
                    <p className="text-slate-400">Direct line between Citizens and Administrators</p>
                </div>
            </div>

            <div className="flex-1 glass-card p-0 flex flex-col overflow-hidden relative border-white/5">
                {/* Chat Header */}
                <div className="p-4 border-b border-white/10 bg-white/5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center border border-blue-500/30">
                        <HiOutlineUser className="text-blue-400" size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm">{user.role === 'Admin' ? 'Citizen Support Channel' : 'Admin Support'}</h3>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Live Connection</span>
                        </div>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    {loading ? (
                        <div className="h-full flex items-center justify-center text-slate-500 italic">Initializing chat encrypton...</div>
                    ) : messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-2">
                            <HiOutlineChatBubbleLeftRight size={48} className="opacity-20" />
                            <p className="italic">No messages yet. Start the conversation!</p>
                        </div>
                    ) : (
                        messages.map((msg, idx) => {
                            const isMe = msg.sender === user._id;
                            const isAdmin = msg.senderName === 'Admin' || (msg.role === 'Admin' && !isMe);
                            
                            return (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`max-w-[70%] group`}>
                                        <div className={`flex items-center gap-2 mb-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                {isMe ? 'You' : (msg.role === 'Admin' ? 'Admin' : msg.senderName)}
                                            </span>
                                            <HiOutlineClock size={10} className="text-slate-600" />
                                            <span className="text-[10px] text-slate-600">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                        <div className={`p-4 rounded-2xl text-sm ${
                                            isMe 
                                            ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-900/20' 
                                            : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-none'
                                        }`}>
                                            {msg.content}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                    <div ref={scrollRef} />
                </div>

                {/* Input Area */}
                <form onSubmit={handleSendMessage} className="p-4 bg-slate-900/50 border-t border-white/10 flex gap-4">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type your message here..."
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-blue-500/50 transition-all text-sm"
                    />
                    <button
                        type="submit"
                        disabled={!newMessage.trim()}
                        className="bg-blue-600 p-3 rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50 disabled:grayscale group shadow-lg shadow-blue-600/20"
                    >
                        <HiOutlinePaperAirplane size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Chat;
