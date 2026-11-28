const { Server } = require("socket.io");

let ioInstance = null;

const setupSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST", "PUT", "DELETE"]
        }
    });

    ioInstance = io;

    io.on("connection", (socket) => {
        console.log("⚡ [Socket] Client connected:", socket.id);

        // Join branch room for branch-specific real-time updates
        socket.on("join-branch", ({ branchId, role, username }) => {
            const roomName = `branch-${branchId}`;
            socket.join(roomName);
            socket.data.branchId = branchId;
            socket.data.role = role;
            socket.data.username = username || `User-${socket.id.substring(0, 4)}`;

            console.log(`👤 ${socket.data.username} (${role || 'guest'}) joined branch room: ${roomName}`);
            
            const count = io.sockets.adapter.rooms.get(roomName)?.size || 0;
            io.to(roomName).emit("branch-users-count", { branchId, count });
        });

        // Join specific barber room
        socket.on("join-barber", ({ barberId }) => {
            const roomName = `barber-${barberId}`;
            socket.join(roomName);
            console.log(`💈 Joined barber room: ${roomName}`);
        });

        // Customer real-time queue tracking room
        socket.on("join-tracker", ({ referenceNumber }) => {
            if (referenceNumber) {
                const roomName = `tracker-${referenceNumber}`;
                socket.join(roomName);
                console.log(`🎫 Tracking queue reference: ${roomName}`);
            }
        });

        // Leave branch room
        socket.on("leave-branch", ({ branchId }) => {
            socket.leave(`branch-${branchId}`);
        });

        // Legacy / General event support
        socket.on("join-event", ({ eventId, username }) => {
            socket.join(`event-${eventId}`);
            socket.data.eventId = eventId;
            socket.data.username = username || `Guest-${socket.id.substring(0, 4)}`;
            const currentCount = io.sockets.adapter.rooms.get(`event-${eventId}`)?.size || 0;
            io.to(`event-${eventId}`).emit("viewer-count", currentCount);
        });

        socket.on("send-message", ({ eventId, text }) => {
            const message = {
                id: Math.random().toString(36).substr(2, 9),
                author: socket.data.username,
                text,
                timestamp: new Date().toISOString()
            };
            io.to(`event-${eventId}`).emit("new-message", message);
        });

        socket.on("disconnect", () => {
            console.log("🔌 [Socket] Client disconnected:", socket.id);
        });
    });

    return io;
};

// Global emitter helper for queue and operations
const getIO = () => ioInstance;

const emitToBranch = (branchId, event, data) => {
    if (ioInstance) {
        if (branchId) {
            ioInstance.to(`branch-${branchId}`).emit(event, data);
        }
        // Also emit to global admin room
        ioInstance.to('branch-all').emit(event, data);
    }
};

const emitToTracker = (referenceNumber, event, data) => {
    if (ioInstance && referenceNumber) {
        ioInstance.to(`tracker-${referenceNumber}`).emit(event, data);
    }
};

const emitToBarber = (barberId, event, data) => {
    if (ioInstance && barberId) {
        ioInstance.to(`barber-${barberId}`).emit(event, data);
    }
};

module.exports = setupSocket;
module.exports.getIO = getIO;
module.exports.emitToBranch = emitToBranch;
module.exports.emitToTracker = emitToTracker;
module.exports.emitToBarber = emitToBarber;
