// ฐานข้อมูลจำลอง (LocalStorage)
let db = JSON.parse(localStorage.getItem('sky_db')) || { users: {} };
let currentUser = null;
let currentSeat = null;
let pageStack = []; // สำหรับระบบย้อนกลับ

// 1. ระบบ Auth
function toggleAuth(type) {
    document.getElementById('login-section').style.display = type === 'login' ? 'block' : 'none';
    document.getElementById('reg-section').style.display = type === 'reg' ? 'block' : 'none';
}

function handleRegister() {
    const u = document.getElementById('reg-user').value;
    const e = document.getElementById('reg-email').value;
    const p = document.getElementById('reg-pass').value;

    if (!u || !e || !p) return alert("กรุณากรอกข้อมูลให้ครบ");
    if (db.users[u]) return alert("ชื่อผู้ใช้นี้ถูกใช้งานแล้ว");

    db.users[u] = { pass: p, email: e, photo: null, history: [] };
    localStorage.setItem('sky_db', JSON.stringify(db));
    alert("ลงทะเบียนสำเร็จ!");
    toggleAuth('login');
}

function handleLogin() {
    const u = document.getElementById('log-user').value;
    const p = document.getElementById('log-pass').value;

    if (db.users[u] && db.users[u].pass === p) {
        currentUser = u;
        document.getElementById('auth-page').style.display = 'none';
        document.getElementById('main-content').style.display = 'block';
        updateProfileUI();
        showPage('home-page');
    } else {
        alert("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
    }
}

// 2. ระบบนำทาง (Routing & History)
function showPage(pageId) {
    const currentActive = document.querySelector('.sub-page[style*="block"]');
    if (currentActive && currentActive.id !== pageId) {
        pageStack.push(currentActive.id);
    }
    
    document.querySelectorAll('.sub-page').forEach(p => p.style.display = 'none');
    document.getElementById(pageId).style.display = 'block';
    
    if (pageId === 'booking-page') initSeats();
}

function goBack() {
    if (pageStack.length > 0) {
        const prev = pageStack.pop();
        document.querySelectorAll('.sub-page').forEach(p => p.style.display = 'none');
        document.getElementById(prev).style.display = 'block';
    }
}

// 3. ระบบจองที่นั่ง (สุ่มใหม่เมื่อรีเฟรชหรือเข้าใหม่)
function initSeats() {
    const map = document.getElementById('seat-map');
    map.innerHTML = '';
    currentSeat = null;
    document.getElementById('btn-pay').disabled = true;

    for (let i = 1; i <= 36; i++) {
        const seat = document.createElement('div');
        seat.className = 'seat';
        const sID = Math.ceil(i/6) + String.fromCharCode(64 + (i%6 || 6));
        seat.innerText = sID;

        // สุ่มที่นั่งเต็ม 30%
        if (Math.random() < 0.3) {
            seat.classList.add('occupied');
        } else {
            seat.onclick = function() {
                document.querySelectorAll('.seat').forEach(s => s.classList.remove('selected'));
                this.classList.add('selected');
                currentSeat = sID;
                document.getElementById('display-seat').innerText = sID;
                document.getElementById('btn-pay').disabled = false;
                updatePrice();
            };
        }
        map.appendChild(seat);
    }
}

function updatePrice() {
    const p = document.getElementById('seat-class').value;
    document.getElementById('display-price').innerText = "฿" + parseInt(p).toLocaleString();
}

// 4. ระบบชำระเงิน
function selectPayMethod(m) {
    document.getElementById('pay-bank').style.display = m === 'bank' ? 'block' : 'none';
    document.getElementById('pay-card').style.display = m === 'card' ? 'block' : 'none';
    document.getElementById('pay-qr').style.display = m === 'qr' ? 'block' : 'none';
}

function confirmPayment() {
    const route = document.getElementById('origin').value + " ➔ " + document.getElementById('destination').value;
    const booking = {
        route, seat: currentSeat, price: document.getElementById('display-price').innerText,
        date: document.getElementById('flight-date').value
    };
    
    db.users[currentUser].history.push(booking);
    localStorage.setItem('sky_db', JSON.stringify(db));

    // ส่งข้อมูลไปใบเสร็จ
    document.getElementById('rec-name').innerText = currentUser;
    document.getElementById('rec-email').innerText = db.users[currentUser].email;
    document.getElementById('rec-route').innerText = route;
    document.getElementById('rec-seat').innerText = currentSeat;
    document.getElementById('rec-price').innerText = booking.price;
    
    showPage('receipt-page');
    updateProfileUI();
}

// 5. ระบบโปรไฟล์ & รูปภาพ
function uploadImage(e) {
    const reader = new FileReader();
    reader.onload = function() {
        db.users[currentUser].photo = reader.result;
        document.getElementById('user-img').src = reader.result;
        localStorage.setItem('sky_db', JSON.stringify(db));
    }
    reader.readAsDataURL(e.target.files[0]);
}

function updateProfileUI() {
    const user = db.users[currentUser];
    document.getElementById('prof-name').innerText = currentUser;
    document.getElementById('prof-email').innerText = user.email;
    if (user.photo) document.getElementById('user-img').src = user.photo;
    
    const hist = document.getElementById('booking-history');
    hist.innerHTML = user.history.length ? 
        user.history.map(h => `<div class="glass-card" style="margin-top:10px; padding:15px;">✈️ ${h.route} | 💺 ${h.seat} | 📅 ${h.date}</div>`).join('') : 
        "ยังไม่มีประวัติการจอง";
}

function logout() { location.reload(); }