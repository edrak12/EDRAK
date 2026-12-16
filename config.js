// إعدادات الاتصال بقاعدة بيانات Supabase لمنصة مدارك
const SUPABASE_URL = 'https://onibtlnrcqmlgpgvhape.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_RAAoUrV4Oj8VR7h9jmZVig_2gOOpWb1';

// تهيئة العميل
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
