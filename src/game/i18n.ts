import type { LanguageId } from './types';

const DICT: Record<LanguageId, Record<string, string>> = {
  en: {
    dock_menu: 'Menu',
    dock_staff: 'Staff',
    dock_build: 'Build',
    dock_pasar: 'Pasar',
    dock_quests: 'Misi Boss',
    dock_codex: 'Koleksi',
    dock_rank: 'Rank',
    shop_open: 'BUKA',
    shop_closed: 'TUTUP',
    fever_ready: 'PULL FEVER! 🔥',
    spin_btn: 'Spin',
    floor_1: '1F Street',
    floor_2: '2F Rooftop',
    lang_label: 'English',
  },
  ms: {
    dock_menu: 'Menu',
    dock_staff: 'Pekerja',
    dock_build: 'Hias',
    dock_pasar: 'Pasar',
    dock_quests: 'Misi Tauke',
    dock_codex: 'Buku',
    dock_rank: 'Carta',
    shop_open: 'BUKA',
    shop_closed: 'TUTUP',
    fever_ready: 'TARIK TEH! 🔥',
    spin_btn: 'Roda',
    floor_1: 'Tingkat 1',
    floor_2: 'Tingkat 2',
    lang_label: 'Bahasa Melayu',
  },
  manglish: {
    dock_menu: 'Makan',
    dock_staff: 'Geng',
    dock_build: 'Deko',
    dock_pasar: 'Pasar',
    dock_quests: 'Misi Padu',
    dock_codex: 'Album',
    dock_rank: 'Top Boss',
    shop_open: 'ONZ!',
    shop_closed: 'CHILL',
    fever_ready: 'TARIK KAW!! 🔥',
    spin_btn: 'Ong!',
    floor_1: 'Bawah',
    floor_2: 'Atas VIP',
    lang_label: 'Manglish Lah!',
  },
};

export function tr(lang: LanguageId | undefined, key: string): string {
  const table = DICT[lang ?? 'en'] ?? DICT.en;
  return table[key] ?? DICT.en[key] ?? key;
}
