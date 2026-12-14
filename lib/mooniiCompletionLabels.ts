// Additional product strings for all 17 supported languages.
const copy = {
 en:["Previous cycle","Next cycle","Current cycle","Estimated dates","Recorded period start","Edit cycle settings","Save","Enter a cycle length of 15–60 days and a period length of 1–10 days.","No entries yet","Name","Edit profile","Previous month","Next month"],
 ar:["الدورة السابقة","الدورة التالية","الدورة الحالية","تواريخ تقديرية","بداية الحيض المسجّلة","تعديل إعدادات الدورة","حفظ","أدخلي مدة دورة من 15 إلى 60 يومًا ومدة حيض من يوم إلى 10 أيام.","لا توجد سجلات بعد","الاسم","تعديل الملف الشخصي","الشهر السابق","الشهر التالي"],
 hi:["पिछला चक्र","अगला चक्र","वर्तमान चक्र","अनुमानित तिथियाँ","दर्ज मासिक धर्म की शुरुआत","चक्र सेटिंग बदलें","सहेजें","चक्र की अवधि 15–60 दिन और मासिक धर्म की अवधि 1–10 दिन दर्ज करें।","अभी कोई प्रविष्टि नहीं","नाम","प्रोफ़ाइल बदलें","पिछला महीना","अगला महीना"],
 bn:["আগের চক্র","পরের চক্র","বর্তমান চক্র","আনুমানিক তারিখ","নথিভুক্ত মাসিকের শুরু","চক্রের সেটিংস সম্পাদনা করুন","সংরক্ষণ করুন","চক্রের দৈর্ঘ্য ১৫–৬০ দিন এবং মাসিকের দৈর্ঘ্য ১–১০ দিন লিখুন।","এখনও কোনো তথ্য নেই","নাম","প্রোফাইল সম্পাদনা","আগের মাস","পরের মাস"],
 ms:["Kitaran sebelumnya","Kitaran seterusnya","Kitaran semasa","Tarikh anggaran","Mula haid yang direkodkan","Edit tetapan kitaran","Simpan","Masukkan panjang kitaran 15–60 hari dan tempoh haid 1–10 hari.","Belum ada catatan","Nama","Edit profil","Bulan sebelumnya","Bulan seterusnya"],
 vi:["Chu kỳ trước","Chu kỳ sau","Chu kỳ hiện tại","Ngày ước tính","Ngày bắt đầu kỳ kinh đã ghi","Chỉnh sửa cài đặt chu kỳ","Lưu","Nhập độ dài chu kỳ 15–60 ngày và kỳ kinh 1–10 ngày.","Chưa có bản ghi","Tên","Chỉnh sửa hồ sơ","Tháng trước","Tháng sau"],
 th:["รอบเดือนก่อนหน้า","รอบเดือนถัดไป","รอบเดือนปัจจุบัน","วันที่โดยประมาณ","วันเริ่มมีประจำเดือนที่บันทึกไว้","แก้ไขการตั้งค่ารอบเดือน","บันทึก","ระบุความยาวรอบเดือน 15–60 วัน และระยะเวลามีประจำเดือน 1–10 วัน","ยังไม่มีบันทึก","ชื่อ","แก้ไขโปรไฟล์","เดือนก่อนหน้า","เดือนถัดไป"],
 id:["Siklus sebelumnya","Siklus berikutnya","Siklus saat ini","Perkiraan tanggal","Awal menstruasi yang tercatat","Ubah pengaturan siklus","Simpan","Masukkan panjang siklus 15–60 hari dan durasi menstruasi 1–10 hari.","Belum ada catatan","Nama","Ubah profil","Bulan sebelumnya","Bulan berikutnya"],
 zh:["上一周期","下一周期","当前周期","预计日期","已记录的月经开始日","编辑周期设置","保存","请输入15–60天的周期长度和1–10天的经期长度。","暂无记录","姓名","编辑个人资料","上个月","下个月"],
 ru:["Предыдущий цикл","Следующий цикл","Текущий цикл","Расчётные даты","Записанное начало менструации","Изменить настройки цикла","Сохранить","Укажи длину цикла от 15 до 60 дней и менструации от 1 до 10 дней.","Пока нет записей","Имя","Изменить профиль","Предыдущий месяц","Следующий месяц"],
 uk:["Попередній цикл","Наступний цикл","Поточний цикл","Орієнтовні дати","Записаний початок менструації","Змінити налаштування циклу","Зберегти","Вкажи тривалість циклу 15–60 днів і менструації 1–10 днів.","Поки немає записів","Ім'я","Змінити профіль","Попередній місяць","Наступний місяць"],
 es:["Ciclo anterior","Ciclo siguiente","Ciclo actual","Fechas estimadas","Inicio de menstruación registrado","Editar ajustes del ciclo","Guardar","Introduce un ciclo de 15–60 días y una menstruación de 1–10 días.","Aún no hay registros","Nombre","Editar perfil","Mes anterior","Mes siguiente"],
 fr:["Cycle précédent","Cycle suivant","Cycle actuel","Dates estimées","Début des règles enregistré","Modifier les paramètres du cycle","Enregistrer","Indique un cycle de 15 à 60 jours et des règles de 1 à 10 jours.","Aucune entrée pour le moment","Prénom","Modifier le profil","Mois précédent","Mois suivant"],
 de:["Vorheriger Zyklus","Nächster Zyklus","Aktueller Zyklus","Geschätzte Daten","Erfasster Periodenbeginn","Zykluseinstellungen bearbeiten","Speichern","Gib eine Zykluslänge von 15–60 Tagen und eine Periodenlänge von 1–10 Tagen ein.","Noch keine Einträge","Name","Profil bearbeiten","Vorheriger Monat","Nächster Monat"],
 pt:["Ciclo anterior","Próximo ciclo","Ciclo atual","Datas estimadas","Início da menstruação registrado","Editar configurações do ciclo","Salvar","Informe um ciclo de 15–60 dias e uma menstruação de 1–10 dias.","Ainda não há registros","Nome","Editar perfil","Mês anterior","Próximo mês"],
 ja:["前の周期","次の周期","現在の周期","推定日","記録された月経開始日","周期設定を編集","保存","周期は15〜60日、月経期間は1〜10日で入力してください。","記録はまだありません","名前","プロフィールを編集","前の月","次の月"],
 ko:["이전 주기","다음 주기","현재 주기","예상 날짜","기록된 생리 시작일","주기 설정 수정","저장","주기 길이는 15~60일, 생리 기간은 1~10일로 입력해 주세요.","아직 기록이 없어요","이름","프로필 수정","이전 달","다음 달"],
} as const;
export const completionLocales=Object.keys(copy);
export const completionKeys=["previous","next","current","estimated","recorded","editCycle","save","invalidLengths","empty","name","editProfile","previousMonth","nextMonth"] as const;
export type CompletionLabel=typeof completionKeys[number];
export function completionLabel(locale:string,key:CompletionLabel):string{
 const language=Object.prototype.hasOwnProperty.call(copy,locale)?locale as keyof typeof copy:"en";
 return copy[language][completionKeys.indexOf(key)];
}
