document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    const parkingLotElement = document.getElementById('parking-lot');
    const statusMessageElement = document.getElementById('status-message');
    const slotInfoElement = document.getElementById('slot-info');
    const confirmBtn = document.getElementById('confirm-parking-btn');

    let myAllocatedSlot = null;

    /**
     * Renders the parking lot based on data from the server.
     */
    function renderParkingLot(parkingData) {
        parkingLotElement.innerHTML = '';
        
        parkingData.forEach((slot, index) => {
            const slotElement = document.createElement('div');
            slotElement.classList.add('slot');
            slotElement.textContent = slot.id;
            
            if (slot.status === 'allocated') {
                slotElement.classList.add(slot.id === myAllocatedSlot ? 'allocated' : 'allocated-other');
            } else {
                 slotElement.classList.add(slot.status);
            }
            parkingLotElement.appendChild(slotElement);

            // ✅ NEW: Add a road after the second row (slot B10, which is at index 19)
            if (index === 19) {
                const roadElement = document.createElement('div');
                roadElement.classList.add('road');
                
                const entryPoint = document.createElement('div');
                entryPoint.classList.add('entry-point');
                entryPoint.innerHTML = '← ENTRY';
                
                roadElement.appendChild(entryPoint);
                parkingLotElement.appendChild(roadElement);
            }
        });
    }

    // --- Listen for events from the server ---
    socket.on('initialState', (parkingData) => {
        console.log('Received initial state');
        renderParkingLot(parkingData);
    });

    socket.on('updateState', (parkingData) => {
        console.log('Received updated state');
        renderParkingLot(parkingData);
    });

    socket.on('slotAllocated', (slotId) => {
        myAllocatedSlot = slotId;
        statusMessageElement.textContent = 'Your allocated parking slot is:';
        slotInfoElement.textContent = slotId;
        confirmBtn.disabled = false;
    });

    socket.on('parkingFull', () => {
        statusMessageElement.textContent = 'Sorry, the parking lot is full.';
        slotInfoElement.textContent = 'Please check back later.';
        confirmBtn.disabled = true;
    });

    socket.on('parkingConfirmed', () => {
        statusMessageElement.textContent = 'Thank you! Your car is parked.';
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Parked';
    });

    // --- Send events to the server ---
    confirmBtn.addEventListener('click', () => {
        socket.emit('confirmParking');
    });
});