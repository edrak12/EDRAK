let currentUser = null;
let currentProfile = null;
let allCourses = [];
let siteSettings = {
  site_name: 'مدارك',
  wallet_numbers: '010XXXXXXXX (فودافون كاش)',
  announcement_bar: 'أهلاً بكم في منصة مدارك التعليمية'
};

// تشغيل الوظائف عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', async () => {
  await loadSiteSettings();
  await checkAuthState();
  await loadCourses();
});

// 1. جلب إعدادات المنصة من قاعدة البيانات
async function loadSiteSettings() {
  const { data } = await supabaseClient.from('site_settings').select('*').eq('id', 1).single();
  if (data) {
    siteSettings = data;
    document.getElementById('siteLogo').textContent = data.site_name;
    document.getElementById('announcementBar').textContent = data.announcement_bar;
    const walletEl = document.getElementById('walletInfo');
    if (walletEl) walletEl.textContent = data.wallet_numbers;
  }
}

// 2. التحقق من حالة تسجيل الدخول وتوجيه الأزرار
async function checkAuthState() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const navActions = document.getElementById('navActions');

  if (session) {
    currentUser = session.user;
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .single();

    currentProfile = profile;

    if (profile) {
      let dashboardBtn = '';
      if (profile.role === 'admin') {
        dashboardBtn = `<a href="admin.html" class="btn btn-primary">لوحة الأدمن</a>`;
      } else if (profile.role === 'teacher') {
        dashboardBtn = `<a href="teacher.html" class="btn btn-primary">لوحة المعلم</a>`;
      } else {
        dashboardBtn = `<a href="student.html" class="btn btn-primary">دوراتي</a>`;
      }

      navActions.innerHTML = `
        <span style="font-weight:700; font-size:0.9rem;">أهلاً، ${profile.full_name}</span>
        ${dashboardBtn}
        <button class="btn btn-outline" onclick="logout()">خروج</button>
      `;
    }
  }
}

// 3. تسجيل الدخول
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const errBox = document.getElementById('loginError');
  errBox.style.display = 'none';

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    errBox.textContent = 'بيانات الدخول غير صحيحة أو الحساب غير مفعل.';
    errBox.style.display = 'block';
  } else {
    location.reload();
  }
});

// 4. إنشاء حساب جديد (طالب أو معلم)
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const role = document.getElementById('regRole').value;
  const fullName = document.getElementById('regName').value;
  const phone = document.getElementById('regPhone').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;

  const errBox = document.getElementById('regError');
  const succBox = document.getElementById('regSuccess');
  errBox.style.display = 'none';
  succBox.style.display = 'none';

  const { data, error } = await supabaseClient.auth.signUp({ email, password });
  if (error) {
    errBox.textContent = error.message;
    errBox.style.display = 'block';
    return;
  }

  if (data.user) {
    // المعلم يحتاج موافقة الأدمن أولاً، الطالب يُفعّل تلقائياً
    const isApproved = role === 'student';
    const { error: profileError } = await supabaseClient.from('profiles').insert([{
      id: data.user.id,
      full_name: fullName,
      phone: phone,
      role: role,
      is_approved: isApproved
    }]);

    if (profileError) {
      errBox.textContent = 'حدث خطأ أثناء حفظ البيانات: ' + profileError.message;
      errBox.style.display = 'block';
    } else {
      succBox.textContent = role === 'teacher'
        ? 'تم إنشاء حساب المعلم بنجاح! حسابك الآن في انتظار موافقة الإدارة.'
        : 'تم إنشاء حسابك بنجاح! جاري تحويلك...';
      succBox.style.display = 'block';
      setTimeout(() => location.reload(), 1500);
    }
  }
});

// 5. جلب وعرض الدورات المعتمدة فقط
async function loadCourses() {
  const grid = document.getElementById('coursesGrid');
  const { data, error } = await supabaseClient
    .from('courses')
    .select('*, profiles(full_name)')
    .eq('is_approved', true)
    .order('created_at', { ascending: false });

  if (error) {
    grid.innerHTML = '<p>حدث خطأ في تحميل الدورات.</p>';
    return;
  }

  allCourses = data || [];
  renderCourses(allCourses);
}

function renderCourses(courses) {
  const grid = document.getElementById('coursesGrid');
  if (courses.length === 0) {
    grid.innerHTML = '<p style="color:var(--muted);">لا توجد دورات متاحة في هذا القسم حالياً.</p>';
    return;
  }

  grid.innerHTML = courses.map(c => `
    <div class="course-card">
      ${c.thumbnail_url
        ? `<img src="${c.thumbnail_url}" class="course-thumb" alt="${c.title}">`
        : `<div class="course-thumb">${c.subject} - ${c.grade}</div>`
      }
      <div class="course-body">
        <span class="badge">${c.stage} | ${c.grade}</span>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-meta">المعلم: ${c.profiles?.full_name || 'غير محدد'} • المادة: ${c.subject}</p>
        <div class="course-footer">
          <span class="price">${c.price == 0 ? 'مجاني' : c.price + ' ج.م'}</span>
          <button class="btn btn-primary" onclick="openEnrollModal('${c.id}', '${c.title}', ${c.price}, '${c.teacher_id}')">
            اشترك الآن
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterCourses(stage, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (stage === 'all') {
    renderCourses(allCourses);
  } else {
    renderCourses(allCourses.filter(c => c.stage === stage));
  }
}

// 6. فتح نافذة الاشتراك وحساب العمولة تلقائياً عند الإرسال
function openEnrollModal(courseId, title, price, teacherId) {
  if (!currentUser) {
    openModal('loginModal');
    return;
  }
  document.getElementById('enrollCourseId').value = courseId;
  document.getElementById('enrollTeacherId').value = teacherId;
  document.getElementById('enrollAmount').value = price;
  document.getElementById('enrollCourseTitle').textContent = title;
  document.getElementById('enrollPrice').textContent = price;
  document.getElementById('walletInfo').textContent = siteSettings.wallet_numbers;
  openModal('enrollModal');
}

document.getElementById('enrollForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const courseId = document.getElementById('enrollCourseId').value;
  const teacherId = document.getElementById('enrollTeacherId').value;
  const amount = parseFloat(document.getElementById('enrollAmount').value);
  const paymentPhone = document.getElementById('paymentPhone').value;
  const transactionRef = document.getElementById('transactionRef').value;

  const errBox = document.getElementById('enrollError');
  const succBox = document.getElementById('enrollSuccess');
  errBox.style.display = 'none';

  // جلب نسبة عمولة المعلم لحساب نصيب المنصة وصافي المعلم
  const { data: teacher } = await supabaseClient
    .from('profiles')
    .select('commission_rate')
    .eq('id', teacherId)
    .single();

  const rate = teacher ? parseFloat(teacher.commission_rate) : 20;
  const platformFee = (amount * rate) / 100;
  const teacherEarning = amount - platformFee;

  const { error } = await supabaseClient.from('enrollments').insert([{
    student_id: currentUser.id,
    course_id: courseId,
    payment_phone: paymentPhone,
    transaction_ref: transactionRef,
    amount_paid: amount,
    platform_fee: platformFee,
    teacher_earning: teacherEarning,
    status: 'pending'
  }]);

  if (error) {
    errBox.textContent = 'حدث خطأ أثناء إرسال الطلب: ' + error.message;
    errBox.style.display = 'block';
  } else {
    succBox.textContent = 'تم إرسال طلبك بنجاح! سيتم تفعيل الدورة فور مراجعة التحويل من الإدارة.';
    succBox.style.display = 'block';
    setTimeout(() => closeModal('enrollModal'), 2000);
  }
});

// دوال مساعدة للنوافذ وتسجيل الخروج
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
async function logout() {
  await supabaseClient.auth.signOut();
  location.href = 'index.html';
}
