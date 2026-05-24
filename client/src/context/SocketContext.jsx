import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const newSocket = io('http://localhost:5000');
        setSocket(newSocket);

        newSocket.on('trafficAlert', (data) => {
            toast.error(data.message, { duration: 6000, icon: '🚗' });
        });

        newSocket.on('wasteAlert', (data) => {
            toast.error(data.message, { duration: 6000, icon: '🗑️' });
        });

        newSocket.on('utilityAlert', (data) => {
            toast.error(data.message, { duration: 6000, icon: '⚡' });
        });

        newSocket.on('safetyAlert', (data) => {
            toast.error(data.message, { duration: 8000, icon: '🚨' });
        });

        newSocket.on('newReport', (data) => {
            toast(`${data.user} submitted a new ${data.type} report in ${data.area}`, {
                duration: 5000,
                icon: '🔔',
                style: {
                    borderRadius: '10px',
                    background: '#334155',
                    color: '#fff',
                },
            });
        });

        newSocket.on('announcement', (data) => {
            toast.success(`New Announcement: ${data.title}`, { duration: 5000 });
        });

        return () => newSocket.close();
    }, []);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
