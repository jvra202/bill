import { createClient } from '@supabase/supabase-js';

const app = document.querySelector('#app');
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const toast = (text) => {
  let el = document.querySelector('.sys-toast');
  if (!el) { el = document.createElement('div'); el.className = 'sys-toast'; el.setAttribute('role','status'); document.body.append(el); }
  el.textContent = text; el.classList.add('show'); clearTimeout(window.__toastTimer); window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
};
const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fakeEmail = username => `${username.toLowerCase()}@login.vunbill.app`;

if (!url || !anonKey) {
  app.innerHTML = `<div class="sys-page"><header class="sys-header"><a class="sys-brand" href="/">วนบิล<i>.</i></a></header><section class="sys-card"><h2>เชื่อมต่อ Supabase ก่อนเริ่มใช้</h2><p class="sys-muted">ตั้งค่าโปรเจกต์ฐานข้อมูลและคีย์ในไฟล์ <code>.env.local</code> จากนั้นรัน schema ใน <code>supabase/schema.sql</code></p><div class="sys-divider"></div><p class="sys-muted">ดูขั้นตอนตั้งค่าใน <code>README.md</code> — ไม่มีข้อมูลตัวอย่างถูกโหลดเข้าระบบ</p></section></div>`;
} else {
  const supabase = createClient(url, anonKey);
  start();

  async function start() {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) return showWorkspace(session.user);
    showAuth();
    supabase.auth.onAuthStateChange((_event, session) => session ? showWorkspace(session.user) : showAuth());
  }

  function showAuth(error='') {
    app.innerHTML = `<div class="sys-page" style="max-width:520px"><header class="sys-header"><a class="sys-brand" href="/">วนบิล<i>.</i></a><span class="sys-muted">พื้นที่ส่วนตัวของกลุ่ม</span></header><section class="sys-card"><div class="sys-hero"><h1>จัดการค่าสมัคร<br>ไปด้วยกัน</h1><p>เข้าสู่ระบบหรือสร้างบัญชี เพื่อเริ่มกลุ่มของคุณ</p></div>${error ? `<div class="sys-error">${esc(error)}</div>`:''}<div class="sys-form-grid"><div><label class="sys-label" for="authUser">ชื่อผู้ใช้</label><input class="sys-input" id="authUser" autocomplete="username" placeholder="อย่างน้อย 3 ตัวอักษร"></div><div><label class="sys-label" for="authName">ชื่อที่ให้เพื่อนเห็น</label><input class="sys-input" id="authName" autocomplete="name" placeholder="ชื่อเล่น"></div></div><label class="sys-label" for="authPass">รหัสผ่าน</label><input class="sys-input" id="authPass" type="password" autocomplete="current-password" placeholder="อย่างน้อย 8 ตัวอักษร"><div class="sys-actions"><button class="sys-button" id="signIn">เข้าสู่ระบบ</button><button class="sys-button secondary" id="signUp">สมัครด้วยชื่อผู้ใช้</button></div><div class="sys-divider"></div><button class="sys-button google" id="googleSignIn">เข้าสู่ระบบด้วย Google</button><p class="sys-note">รหัสผ่านถูกจัดการโดยระบบยืนยันตัวตนที่เข้ารหัส เราไม่สามารถเปิดดูรหัสผ่านเดิมได้</p></section></div>`;
    const fields = () => ({ username: document.querySelector('#authUser').value.trim(), name: document.querySelector('#authName').value.trim(), password: document.querySelector('#authPass').value });
    document.querySelector('#signIn').onclick = async () => {
      const { username, password } = fields();
      const { error } = await supabase.auth.signInWithPassword({ email: fakeEmail(username), password });
      if (error) showAuth('เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจชื่อผู้ใช้และรหัสผ่าน');
    };
    document.querySelector('#signUp').onclick = async () => {
      const { username, name, password } = fields();
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return showAuth('ชื่อผู้ใช้ใช้ตัวอักษรอังกฤษ ตัวเลข หรือ _ ความยาว 3–24 ตัว');
      if (password.length < 8) return showAuth('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
      if (!name) return showAuth('ใส่ชื่อที่ให้เพื่อนเห็นก่อนสมัคร');
      const { error } = await supabase.auth.signUp({ email: fakeEmail(username), password, options: { data: { username, display_name: name } } });
      if (error) showAuth('สมัครไม่สำเร็จ ตรวจว่าชื่อนี้ถูกใช้แล้วหรือยัง');
      else toast('สร้างบัญชีแล้ว กำลังเข้าสู่ระบบ');
    };
    document.querySelector('#googleSignIn').onclick = async () => {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
      if (error) showAuth('Google sign-in ยังตั้งค่าไม่ครบใน Supabase');
    };
  }

  async function showWorkspace(user) {
    const metadata = user.user_metadata || {};
    let { data: profile } = await supabase.from('profiles').select('display_name,username').eq('id', user.id).maybeSingle();
    if (!profile) {
      const display_name = metadata.display_name || metadata.full_name || metadata.name || user.email?.split('@')[0] || 'สมาชิก';
      const username = metadata.username || null;
      const result = await supabase.from('profiles').upsert({ id: user.id, display_name, username }, { onConflict: 'id' }).select('display_name,username').maybeSingle();
      profile = result.data || { display_name, username };
    }
    const { data: rows, error } = await supabase.from('group_members').select('role,groups(id,name,invite_code,created_at)').eq('user_id', user.id).order('joined_at', { ascending: false });
    if (error) { app.innerHTML = `<div class="sys-page"><p class="sys-error">โหลดกลุ่มไม่ได้: ${esc(error.message)}</p></div>`; return; }
    const groups = (rows || []).map(x => ({ ...x.groups, role: x.role })).filter(Boolean);
    const greeting = profile.display_name || 'สมาชิก';
    app.innerHTML = `<div class="sys-page"><header class="sys-header"><a class="sys-brand" href="/">วนบิล<i>.</i></a><div class="sys-user"><div><strong>${esc(greeting)}</strong><small>${esc(profile.username ? '@'+profile.username : 'บัญชี Google')}</small></div><button class="sys-signout" id="signOut">ออกจากระบบ</button></div></header><section class="sys-hero"><h1>กลุ่มของคุณ</h1><p>คุณอยู่ใน <strong>${groups.length}</strong> กลุ่ม${groups.length ? ' — เลือกดูโค้ดเชิญหรือจัดการกลุ่มของคุณ' : ' — สร้างกลุ่มหรือเข้าร่วมด้วยโค้ดจากเพื่อน'}</p><div class="sys-actions"><button class="sys-button" id="createGroup">＋ สร้างกลุ่ม</button><button class="sys-button secondary" id="joinGroup">เข้าร่วมด้วยโค้ด</button></div></section><section class="sys-card"><div class="sys-groups-head"><div><h2>กลุ่มที่คุณอยู่ <span class="sys-count">${groups.length}</span></h2><p class="sys-muted">จำนวนและรายชื่อกลุ่มที่บัญชีนี้เป็นสมาชิก</p></div></div>${groups.length ? `<div class="sys-group-list">${groups.map((g,i)=>`<article class="sys-group"><div class="sys-group-top"><span class="sys-group-badge">${esc((g.name||'G').slice(0,1).toUpperCase())}</span><div><strong>${esc(g.name)}</strong><small>${g.role==='leader'?'หัวหน้ากลุ่ม':'สมาชิก'} · โค้ด ${esc(g.invite_code)}</small></div></div></article>`).join('')}</div>` : '<div class="sys-empty">ยังไม่มีกลุ่มในบัญชีนี้<br>สร้างกลุ่มใหม่ หรือกรอกโค้ดที่เพื่อนส่งให้เพื่อเข้าร่วม</div>'}</section><section class="sys-card"><h2>เริ่มจัดการค่าสมัคร</h2><p class="sys-muted">เมื่อมีกลุ่มแล้ว ระบบจะบันทึกรายการสมัคร ยอดค้าง และสลิปแยกตามกลุ่มให้สมาชิกดูร่วมกัน</p><p class="sys-note">ยังไม่มีข้อมูลตัวอย่างในระบบ · ข้อมูลจะเริ่มจากกลุ่มที่คุณสร้างหรือเข้าร่วม</p></section></div>`;
    document.querySelector('#signOut').onclick = () => supabase.auth.signOut();
    document.querySelector('#createGroup').onclick = () => groupPrompt('สร้างกลุ่ม', 'ชื่อกลุ่ม', async name => {
      const { error: createError } = await supabase.rpc('create_group', { group_name: name });
      if (createError) return toast(`สร้างกลุ่มไม่สำเร็จ: ${createError.message}`);
      await showWorkspace(user); toast('สร้างกลุ่มแล้ว คุณเป็นหัวหน้ากลุ่ม');
    });
    document.querySelector('#joinGroup').onclick = () => groupPrompt('เข้าร่วมกลุ่ม', 'โค้ดกลุ่ม', async code => {
      const { error: joinError } = await supabase.rpc('join_group', { code });
      if (joinError) return toast('โค้ดไม่ถูกต้อง หรือเข้ากลุ่มนี้อยู่แล้ว');
      await showWorkspace(user); toast('เข้าร่วมกลุ่มแล้ว');
    });
  }

  function groupPrompt(title, label, submit) {
    const value = prompt(`${title}\n${label}:`);
    if (value?.trim()) submit(value.trim());
  }
}
