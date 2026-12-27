const dialog = document.getElementById('appDialog');
const dialogContent = document.getElementById('dialogContent');
const toast = document.getElementById('toast');
let toastTimer;

const svg = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19M16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19"/></svg>',
  slip: '<svg viewBox="0 0 24 24"><path d="M12 16V4m-4 4 4-4 4 4M5 15v4h14v-4"/></svg>',
  group: '<svg viewBox="0 0 24 24"><path d="M4 7.5h16v12H4zM4 9V6a2 2 0 0 1 2-2h10M15 13h5"/><circle cx="15" cy="13" r=".7"/></svg>'
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function openDialog(title, copy, icon, body, action = 'ปิด') {
  dialogContent.innerHTML = `<div class="dialog-content-icon">${icon}</div><h2 class="dialog-title">${title}</h2><p class="dialog-copy">${copy}</p>${body}<button class="dialog-action" type="button" data-dialog-action>${action}</button>`;
  dialog.showModal();
  dialogContent.querySelector('[data-dialog-action]')?.addEventListener('click', () => dialog.close());
}

function inviteDialog() {
  openDialog('ชวนเพื่อนเข้ากลุ่ม', 'ส่งโค้ดนี้ให้เพื่อน แล้วให้เลือก “เข้าร่วมกลุ่ม” เพื่อดูรายการและยอดที่แชร์กัน', svg.people, '<div class="code-box">WEEKEND24</div><p class="dialog-copy" style="margin:10px 0 0;text-align:center">โค้ดตัวอย่าง · ใช้ได้ไม่จำกัดในเดโมนี้</p>', 'คัดลอกโค้ด');
  dialogContent.querySelector('[data-dialog-action]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('WEEKEND24'); showToast('คัดลอกโค้ด WEEKEND24 แล้ว'); }
    catch { showToast('โค้ดเข้ากลุ่ม: WEEKEND24'); }
    dialog.close();
  });
}

function groupDialog() {
  openDialog('กลุ่มของฉัน', 'สร้างกลุ่มใหม่แล้วคุณจะเป็นหัวหน้ากลุ่ม หรือกรอกโค้ดเพื่อเข้าร่วมกลุ่มเพื่อน', svg.group,
    '<label class="dialog-label" for="joinCode">โค้ดเข้ากลุ่ม</label><input class="dialog-input" id="joinCode" placeholder="เช่น WEEKEND24" maxlength="16"><div class="dialog-row" style="margin-top:12px"><button class="dialog-action" type="button" id="joinGroup">เข้าร่วมกลุ่ม</button><button class="dialog-action" type="button" id="createGroup">สร้างกลุ่มใหม่</button></div>');
  dialogContent.querySelector('[data-dialog-action]')?.remove();
  dialogContent.querySelector('#joinGroup').addEventListener('click', () => {
    const code = dialogContent.querySelector('#joinCode').value.trim();
    if (!code) { dialogContent.querySelector('#joinCode').focus(); showToast('กรอกโค้ดกลุ่มก่อนนะ'); return; }
    dialog.close(); showToast(`ส่งคำขอเข้าร่วมกลุ่ม ${code.toUpperCase()} แล้ว (เดโม)`);
  });
  dialogContent.querySelector('#createGroup').addEventListener('click', () => {
    openDialog('สร้างกลุ่มใหม่', 'คุณจะเป็นหัวหน้ากลุ่มและจัดการสมาชิกกับรายการสมัครได้', svg.group,
      '<label class="dialog-label" for="groupName">ชื่อกลุ่ม</label><input class="dialog-input" id="groupName" placeholder="เช่น เพื่อนหอ 4/2">', 'สร้างกลุ่ม');
    dialogContent.querySelector('[data-dialog-action]').addEventListener('click', () => {
      const name = dialogContent.querySelector('#groupName').value.trim();
      if (!name) { dialogContent.querySelector('#groupName').focus(); showToast('ใส่ชื่อกลุ่มก่อนนะ'); return; }
      dialog.close(); showToast(`สร้างกลุ่ม “${name}” สำเร็จ · คุณเป็นหัวหน้ากลุ่ม (เดโม)`);
    });
  });
}

document.getElementById('todayLabel').textContent = new Intl.DateTimeFormat('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
document.getElementById('inviteBtn').addEventListener('click', inviteDialog);
document.querySelector('.switch-group').addEventListener('click', groupDialog);
document.getElementById('addSubscription').addEventListener('click', () => {
  openDialog('เพิ่มรายการสมัคร', 'ใส่ข้อมูลบริการและยอดรวม แล้วเดโมจะแสดงรายการนี้ในกลุ่ม', svg.plus,
    '<label class="dialog-label" for="serviceName">ชื่อบริการ</label><input class="dialog-input" id="serviceName" placeholder="เช่น YouTube Premium"><label class="dialog-label" for="serviceAmount">ยอดรวมต่อรอบ (บาท)</label><input class="dialog-input" id="serviceAmount" type="number" min="1" placeholder="เช่น 179"><label class="dialog-label" for="serviceDay">วันตัดรอบ</label><input class="dialog-input" id="serviceDay" type="number" min="1" max="31" placeholder="เช่น 18">', 'บันทึกรายการ');
  dialogContent.querySelector('[data-dialog-action]').addEventListener('click', () => {
    const name = dialogContent.querySelector('#serviceName').value.trim();
    const amount = dialogContent.querySelector('#serviceAmount').value;
    if (!name || !amount) { showToast('กรอกชื่อบริการและยอดรวมก่อนนะ'); return; }
    dialog.close(); showToast(`เพิ่ม ${name} ฿${Number(amount).toLocaleString('th-TH')} แล้ว (เดโม)`);
  });
});
document.getElementById('addMember').addEventListener('click', inviteDialog);
document.getElementById('remindBtn').addEventListener('click', () => showToast('ส่งการแจ้งเตือนยอดค้างให้สมาชิกแล้ว (เดโม)'));
document.querySelectorAll('.remind-person').forEach(button => button.addEventListener('click', () => showToast(`เตือน ${button.dataset.name} แล้ว (เดโม)`)));
document.querySelectorAll('.mark-paid').forEach(button => button.addEventListener('click', () => {
  openDialog('ตรวจสลิปจากพีท', 'ภาพนี้ส่งมาเพื่อยืนยันค่า Spotify Family จำนวน ฿39.80 · วันนี้ 10:42', svg.slip,
    '<div class="slip-preview">ตัวอย่างภาพสลิป · ยังไม่ได้ตรวจสอบกับธนาคาร</div><p class="dialog-copy" style="margin:0">การกดยืนยันในเดโมเป็นการเปลี่ยนสถานะตัวอย่างเท่านั้น</p>', 'ยืนยันการรับเงิน');
  dialogContent.querySelector('[data-dialog-action]').addEventListener('click', () => { dialog.close(); showToast('ยืนยันยอดของพีทแล้ว (เดโม)'); });
}));
document.getElementById('reviewSlip').addEventListener('click', () => document.querySelector('.mark-paid')?.click());
document.getElementById('memberDetails').addEventListener('click', () => showToast('แสดงสมาชิกทั้ง 5 คนในหน้านี้แล้ว'));
document.getElementById('allSubscriptions').addEventListener('click', () => showToast('รายการสมัครทั้งหมดแสดงอยู่ในหน้านี้แล้ว'));
document.getElementById('allActivity').addEventListener('click', () => showToast('กำลังดูประวัติล่าสุดของกลุ่ม'));
document.getElementById('profileBtn').addEventListener('click', () => showToast('โปรไฟล์ นัท วัฒนา · หัวหน้ากลุ่ม'));
document.querySelector('.notification').addEventListener('click', () => showToast('ยังไม่มีการแจ้งเตือนใหม่'));
document.getElementById('mobileMore').addEventListener('click', groupDialog);
document.querySelectorAll('.row-menu').forEach(button => button.addEventListener('click', () => showToast('ตัวเลือกแก้ไขรายการจะอยู่ในเวอร์ชันระบบจริง')));
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
