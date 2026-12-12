export interface Teacher { id: string; email: string; name: string; trialStart: string; hasPassword?: boolean }

export interface Student {
  id: string;
  name: string;
  grade: string;                         // kademe
  subjects: string[];                    // dersler
  parentPhone: string;                   // veli telefonu
  canLogin: boolean;                     // öğrenci kendi paneline girsin mi (isteğe bağlı)
  studentToken: string;                  // öğrenci bağlantısı
  parentToken: string;                   // veli bağlantısı (veli hesap açmaz)
  weeklyGoals: Record<string, number>;   // ders -> haftalık soru hedefi
  createdAt: string;
}

export interface PlanTask { id: string; studentId: string; date: string; subject: string; text: string; done: boolean; doneAt?: string }
export interface QuestionLog { id: string; studentId: string; date: string; subject: string; correct: number; wrong: number; blank: number }
export type BookKind = 'kaynak' | 'okuma';
export interface Book {
  id: string; studentId: string; kind: BookKind; title: string; subject?: string;
  total: number; done: number;           // kaynak: test/ünite, okuma: sayfa
  startDate: string; dueDate: string; lastUpdate: string;
}

export type CandidateStage = 'yeni' | 'gorusuldu' | 'onkayit' | 'kayit' | 'vazgecti';
export type CallStatus = 'aranmadi' | 'ulasilamadi' | 'ulasildi' | 'geri-donus' | 'randevu';
export type CallResult = '' | 'olumlu' | 'dusunuyor' | 'fiyat' | 'olumsuz';
export interface FollowUp { id: string; date: string; channel: 'telefon' | 'whatsapp' | 'yuzyuze' | 'eposta'; note: string; callStatus?: CallStatus; result?: CallResult }
export interface Candidate {
  id: string; createdAt: string; stage: CandidateStage;
  // Profil
  name: string; grade: string; school: string; subjects: string[]; goal: string;
  birthDate: string; gender: '' | 'kiz' | 'erkek'; tcNo: string; photo: string; // fotoğraf: küçültülmüş data URL
  season: string; branch: string; // sezon ve kurum/şube
  // İletişim
  parentName: string; parentPhone: string; email: string; preferredChannel: FollowUp['channel']; studentPhone: string; address: string;
  // Takip
  nextAction: string; nextActionDate: string; followUps: FollowUp[];
  callStatus: CallStatus; callResult: CallResult; callDate: string; // görüşme durumu, sonucu, aranma tarihi
  // Ön kayıt
  pkg: string; startDate: string; fee: string; preRegDate: string; deposit: boolean;
  // Ek bilgiler
  source: string; tags: string[]; notes: string;
  studentId?: string; // öğrenciye dönüştürüldüyse
}
export interface Db { students: Student[]; tasks: PlanTask[]; questions: QuestionLog[]; books: Book[]; candidates: Candidate[] }
