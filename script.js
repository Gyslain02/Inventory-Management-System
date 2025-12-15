
const STORAGE = {
    USERS: 'ims_users',
    ITEMS: 'ims_items',
    THEME: 'ims_theme',
    SESSION: 'ims_session'
};


function readUsers() { return JSON.parse(localStorage.getItem(STORAGE.USERS) || '[]'); }
function writeUsers(users) { localStorage.setItem(STORAGE.USERS, JSON.stringify(users)); }
function readItems() { return JSON.parse(localStorage.getItem(STORAGE.ITEMS) || '[]'); }
function writeItems(items) { localStorage.setItem(STORAGE.ITEMS, JSON.stringify(items)); }
function setTheme(theme) { document.body.className = theme; localStorage.setItem(STORAGE.THEME, theme); }
function loadTheme() { const t = localStorage.getItem(STORAGE.THEME) || 'light'; document.body.className = t; }
function showMsg(el, text, success = true) { el.textContent = text; el.style.color = success ? 'green' : 'crimson'; setTimeout(() => el.textContent = '', 4000); }

/* ENSURE ADMIN ACCOUNT */
(function ensureAdmin() {
    let users = readUsers();
    if(!users.find(u => u.username === 'admin')){
        users.push({username:'admin', names:'Administrator', phone:'000000000', password:'admin123', role:'admin'});
        writeUsers(users);
    }
})();

/* THEME TOGGLE */
loadTheme();
document.addEventListener('keydown', e => {
    if(e.key.toLowerCase() === 'f') {
        const newTheme = document.body.classList.contains('light') ? 'dark' : 'light';
        setTheme(newTheme);
    }
});
document.addEventListener('click', e => {
    if(e.target && e.target.id === 'changeTheme'){
        const newTheme = document.body.classList.contains('light') ? 'dark' : 'light';
        setTheme(newTheme);
    }
});

/*  REGISTER PAGE */
const registerForm = document.getElementById('registerForm');
if(registerForm){
    registerForm.addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value.trim();
        const names = document.getElementById('regNames').value.trim();
        const phone = document.getElementById('regPhone').value.trim();
        const password = document.getElementById('regPassword').value;
        const msg = document.getElementById('regMessage');

        if(!/^[A-Za-z0-9_-]{3,}$/.test(username)){ showMsg(msg,'Username must be at least 3 characters (letters/numbers/_/-)',false); return; }
        if(!/^[A-Za-z\s]+$/.test(names)){ showMsg(msg,'Full name must contain only letters and spaces', false); return; }
        if(!/^\+?\d{7,15}$/.test(phone)){ showMsg(msg,'Invalid phone number', false); return; }
        if(password.length < 4){ showMsg(msg,'Password must be at least 4 characters', false); return; }

        const users = readUsers();
        if(users.find(u => u.username === username)){ showMsg(msg,'Username already exists', false); return; }

        users.push({ username, names, phone, password, role: 'user' });
        writeUsers(users);
        showMsg(msg,'Registration successful! Redirecting to login...', true);
        setTimeout(()=> location.href='login.html', 1000);
    });
}

/* LOGIN PAGE */
const loginForm = document.getElementById('loginForm');
if(loginForm){
    loginForm.addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const msg = document.getElementById('loginMessage');

        const users = readUsers();
        const user = users.find(u => u.username === username && u.password === password);
        if(!user){ showMsg(msg, 'Invalid credentials', false); return; }

        localStorage.setItem(STORAGE.SESSION, JSON.stringify({username: user.username, role: user.role}));
        showMsg(msg,'Login successful!', true);

        setTimeout(() => {
            if(user.role === 'admin') location.href='admin.html';
            else location.href='inventory.html';
        }, 700);
    });
}

/* LOGOUT */
document.addEventListener('click', e => {
    if(e.target && e.target.id === 'logoutBtn'){
        localStorage.removeItem(STORAGE.SESSION);
        location.href='login.html';
    }
});

/* INVENTORY PAGE */
const itemForm = document.getElementById('itemForm');
if(itemForm){
    const session = JSON.parse(localStorage.getItem(STORAGE.SESSION) || 'null');
    if(!session) location.href='login.html';

    document.getElementById('currentUser').textContent = session.username + (session.role==='admin'? ' (admin)':'');
    
    // Admin button
    const goAdminBtn = document.getElementById('goAdminBtn');
    if(goAdminBtn){
        if(session.role === 'admin') goAdminBtn.style.display='inline-block';
        goAdminBtn.addEventListener('click', ()=> location.href='admin.html');
    }

    function renderItems(){
        const items = readItems().filter(i => i.owner === session.username);
        let filtered = items;
        const q = document.getElementById('searchInput').value.trim().toLowerCase();
        const status = document.getElementById('statusFilter').value;

        if(q) filtered = filtered.filter(i => i.name.toLowerCase().includes(q));
        if(status) filtered = filtered.filter(i => i.status === status);

        const list = document.getElementById('itemsList'); list.innerHTML='';
        if(filtered.length===0) list.innerHTML='<div>No items yet</div>';
        filtered.forEach(it => {
            const div = document.createElement('div');
            div.dataset.id = it.id;
            div.innerHTML = `<strong>${it.name}</strong> — ${it.quantity} — RWF ${it.price.toFixed(2)} 
                <em>${it.status}</em>
                <div class="actions">
                    <button class="editBtn" data-id="${it.id}">Edit</button>
                    <button class="deleteBtn" data-id="${it.id}">Delete</button>
                </div>`;
            list.appendChild(div);
        });
    }

    renderItems();

    itemForm.addEventListener('submit', e => {
        e.preventDefault();
        const idInput = document.getElementById('editId').value;
        const name = document.getElementById('itemName').value.trim();
        const quantity = Number(document.getElementById('itemQuantity').value);
        const price = Number(document.getElementById('itemPrice').value);
        const status = document.getElementById('itemStatus').value;

        if(!/^[A-Za-z\s]+$/.test(name)){ alert('Name must contain only letters and spaces'); return; }
        if(quantity <= 0){ alert('Quantity must be a positive number'); return; }
        if(price < 0){ alert('Price must be a positive number'); return; }
        if(!status){ alert('Status is required'); return; }

        const items = readItems();
        if(idInput){
            const idx = items.findIndex(i => i.id===idInput && i.owner===session.username);
            if(idx===-1){ alert('Item not found'); return; }
            items[idx] = {...items[idx], name, quantity, price, status};
            writeItems(items);
            alert('Item updated');
            document.getElementById('formTitle').textContent='Add Item';
            document.getElementById('saveItem').textContent='Save Item';
            document.getElementById('editId').value='';
        } else {
            items.push({id:'it_'+Date.now(), owner:session.username, name, quantity, price, status});
            writeItems(items);
            alert('Item added');
        }
        itemForm.reset();
        renderItems();
    });

    // Edit/Delete buttons
    document.getElementById('itemsList').addEventListener('click', e => {
        const id = e.target.dataset.id;
        if(e.target.classList.contains('editBtn')){
            const items = readItems();
            const it = items.find(x => x.id===id && x.owner===session.username);
            if(!it){ alert('Item not found'); return; }
            document.getElementById('editId').value=it.id;
            document.getElementById('itemName').value=it.name;
            document.getElementById('itemQuantity').value=it.quantity;
            document.getElementById('itemPrice').value=it.price;
            document.getElementById('itemStatus').value=it.status;
            document.getElementById('formTitle').textContent='Edit Item';
            document.getElementById('saveItem').textContent='Update Item';
        }
        if(e.target.classList.contains('deleteBtn')){
            if(!confirm('Delete this item?')) return;
            let items = readItems();
            items = items.filter(x=> !(x.id===id && x.owner===session.username));
            writeItems(items);
            renderItems();
            alert('Item deleted');
        }
    });

    document.getElementById('searchInput').addEventListener('input', renderItems);
    document.getElementById('statusFilter').addEventListener('change', renderItems);
}

/* ADMIN PAGE */
const adminAddUserForm = document.getElementById('adminAddUserForm');
if(adminAddUserForm){
    const session = JSON.parse(localStorage.getItem(STORAGE.SESSION) || 'null');
    if(!session || session.role!=='admin') location.href='login.html';
    document.getElementById('adminUser').textContent = session.username;

    const usersListDiv = document.getElementById('usersList');
    const adminItemsList = document.getElementById('adminItemsList');
    const adminUserFilter = document.getElementById('adminUserFilter');
    const adminStatusFilter = document.getElementById('adminStatusFilter');
    const adminSearch = document.getElementById('adminSearch');

    function renderUsers(){
        const users = readUsers();
        usersListDiv.innerHTML='';
        users.forEach(u => {
            const d = document.createElement('div');
            d.innerHTML = `<strong>${u.username}</strong> — ${u.names} — ${u.phone} — role:${u.role}
            <div class="actions">
                <button class="editUser" data-username="${u.username}">Edit</button>
                <button class="delUser" data-username="${u.username}">Delete</button>
            </div>`;
            usersListDiv.appendChild(d);
        });

        adminUserFilter.innerHTML='<option value="">All users</option>'+
            users.map(u=>`<option value="${u.username}">${u.username}</option>`).join('');
    }

    function renderAllItems(){
        let items = readItems();
        const userF = adminUserFilter.value;
        const statusF = adminStatusFilter.value;
        const q = adminSearch.value.trim().toLowerCase();

        if(userF) items = items.filter(i=>i.owner===userF);
        if(statusF) items = items.filter(i=>i.status===statusF);
        if(q) items = items.filter(i=>i.name.toLowerCase().includes(q));

        adminItemsList.innerHTML='';
        if(items.length===0) adminItemsList.innerHTML='<div>No items</div>';
        items.forEach(it=>{
            const d = document.createElement('div');
            d.innerHTML = `<strong>${it.name}</strong> — ${it.quantity} — RWF ${it.price.toFixed(2)}  
            <em>${it.status}</em> 
            <small>${it.owner}</small>
            <div class="actions">
                <button class="delItem" data-id="${it.id}">Delete</button>
            </div>`;
            adminItemsList.appendChild(d);
        });
    }

    renderUsers(); renderAllItems();

    // Admin Add User
    adminAddUserForm.addEventListener('submit', e=>{
        e.preventDefault();
        const username = document.getElementById('admUsername').value.trim();
        const names = document.getElementById('admNames').value.trim();
        const phone = document.getElementById('admPhone').value.trim();
        const password = document.getElementById('admPassword').value;

        const users = readUsers();
        if(users.find(u=>u.username===username)){ alert('Username exists'); return; }
        users.push({username,names,phone,password,role:'user'});
        writeUsers(users);
        alert('User added');
        adminAddUserForm.reset();
        renderUsers();
    });

    // Users actions
    usersListDiv.addEventListener('click', e=>{
        const username = e.target.dataset.username;
        if(e.target.classList.contains('delUser')){
            if(!confirm('Delete user and all their items?')) return;
            let users = readUsers(); users = users.filter(u=>u.username!==username); writeUsers(users);
            let items = readItems(); items = items.filter(i=>i.owner!==username); writeItems(items);
            alert('User deleted');
            renderUsers(); renderAllItems();
        }
        if(e.target.classList.contains('editUser')){
            const users = readUsers();
            const u = users.find(x=>x.username===username);
            const newName = prompt('Full name', u.names); if(newName===null) return;
            const newPhone = prompt('Phone', u.phone); if(newPhone===null) return;
            u.names=newName; u.phone=newPhone;
            writeUsers(users);
            alert('User updated');
            renderUsers();
        }
    });

    // Admin items actions
    adminItemsList.addEventListener('click', e=>{
        const id = e.target.dataset.id;
        if(e.target.classList.contains('delItem')){
            if(!confirm('Delete this item?')) return;
            let items = readItems(); items = items.filter(i=>i.id!==id); writeItems(items);
            alert('Item deleted');
            renderAllItems();
        }
    });

    adminUserFilter.addEventListener('change', renderAllItems);
    adminStatusFilter.addEventListener('change', renderAllItems);
    adminSearch.addEventListener('input', renderAllItems);
}

