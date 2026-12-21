import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PrivacyActions from "@/components/PrivacyActions";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <div className="site-container max-w-3xl space-y-6">
          <h1 className="text-3xl font-black">Privacy / Maxfiylik / Конфиденциальность</h1>
          <div className="brutal-card p-6 space-y-5">
            <section>
              <h2 className="font-black">Uzbek</h2>
              <p className="mt-2 text-sm text-(--text-muted)">
                Telegram ID, ism, foydalanuvchi nomi, til va viktorina natijalaringiz saqlanishi mumkin.
                Telefon raqami yoki elektron pochta talab qilinmaydi. Ma&apos;lumotlarni /delete buyrugi orqali yoki profilni o&apos;chirish tugmasi orqali o&apos;chirishingiz mumkin.
              </p>
            </section>
            <section>
              <h2 className="font-black">Russian</h2>
              <p className="mt-2 text-sm text-(--text-muted)">
                Мы можем хранить Telegram ID, имя, имя пользователя, язык и результаты викторин.
                Номер телефона и электронная почта не запрашиваются. Данные можно удалить командой /delete или кнопкой удаления профиля.
              </p>
            </section>
            <section>
              <h2 className="font-black">English</h2>
              <p className="mt-2 text-sm text-(--text-muted)">
                We may store your Telegram ID, name, username, language and quiz results.
                We do not ask for phone numbers or email addresses. Delete your data with /delete or the profile delete button.
              </p>
            </section>
          </div>
          <PrivacyActions />
        </div>
      </main>
      <Footer />
    </div>
  );
}
