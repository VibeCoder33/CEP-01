const express = require('express');
const http = require('http');
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

let parkingData = [];
const TOTAL_SLOTS = 40;

function initializeParkingLot() {
    console.log("Initializing parking lot...");
    parkingData = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
        const row = String.fromCharCode(65 + Math.floor(i / 10));
        const number = (i % 10) + 1;
        return {
            id: `${row}${number}`,
            status: 'available',
            allocatedTo: null
        };
    });
}

initializeParkingLot();

// --- Real-time Logic ---
io.on('connection', (socket) => {
    console.log(`A user connected: ${socket.id}`);

    // 1. Send the current parking state to the newly connected user
    socket.emit('initialState', parkingData);

    // 2. 🎯 ALLOCATION LOGIC UPDATED TO BE RANDOM
    const availableSlots = parkingData.filter(slot => slot.status === 'available');

    if (availableSlots.length > 0) {
        // Pick a random slot from the array of available ones
        const randomIndex = Math.floor(Math.random() * availableSlots.length);
        const randomSlot = availableSlots[randomIndex];

        randomSlot.status = 'allocated';
        randomSlot.allocatedTo = socket.id;

        socket.emit('slotAllocated', randomSlot.id);
        io.emit('updateState', parkingData);
    } else {
        socket.emit('parkingFull');
    }

    // 3. Handle when a user confirms they have parked
    socket.on('confirmParking', () => {
        const userSlot = parkingData.find(slot => slot.allocatedTo === socket.id);
        if (userSlot) {
            userSlot.status = 'occupied';
            userSlot.allocatedTo = null;
            socket.emit('parkingConfirmed');
            io.emit('updateState', parkingData);
        }
    });

    // 4. Handle when a user disconnects
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        const allocatedSlot = parkingData.find(slot => slot.allocatedTo === socket.id);
        if (allocatedSlot) {
            console.log(`Slot ${allocatedSlot.id} is now free.`);
            allocatedSlot.status = 'available';
            allocatedSlot.allocatedTo = null;
            io.emit('updateState', parkingData);
        }
    });
});

server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});