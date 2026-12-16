// إعدادات الاتصال بقاعدة بيانات Supabase لمنصة مدارك
const SUPABASE_URL = 'https://lrhxkhfwixycdqfmnxxq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8faQ05b__BNJO6LTJSBAdg_ALKZ046G';

// تهيئة العميل
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
