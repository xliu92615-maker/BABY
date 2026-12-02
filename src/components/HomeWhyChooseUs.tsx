import React from 'react';
import { Globe, Compass, Sparkles, GraduationCap, ShieldCheck } from 'lucide-react';

const FEATURES = [
  {
    title: '國際遊學資源',
    description: '探索世界，拓展國際視野',
    Icon: Globe,
  },
  {
    title: '客製化留遊學',
    description: '依照孩子需求規劃學習方向',
    Icon: Compass,
  },
  {
    title: '多元活動課程',
    description: '豐富主題，探索多元興趣',
    Icon: Sparkles,
  },
  {
    title: '專業師資團隊',
    description: '重視教學品質與專業引導',
    Icon: GraduationCap,
  },
  {
    title: '優質活動環境',
    description: '整潔舒適，安心參與',
    Icon: ShieldCheck,
  },
];

export default function HomeWhyChooseUs() {
  return (
    <section className="py-20 sm:py-24 bg-[#fdfcf9] border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 區塊標題與兩段介紹文字 */}
        <div className="max-w-3xl mx-auto text-center mb-12 sm:mb-16">
          <h2 className="text-3xl md:text-4xl font-black text-[#002B5B] mb-4 tracking-tight">
            為什麼選擇國際教育發展團隊？
          </h2>
          <div className="w-16 h-1.5 bg-[#C5A059] mx-auto rounded-full mb-8" />

          <div className="space-y-4 text-base sm:text-lg text-slate-600 font-medium leading-[1.85]">
            <p>
              從多元親子活動、特色教育課程，到海外遊學與留學規劃，Global Edu 整合豐富教育資源，重視每一個學習細節與家庭需求。
            </p>
            <p>
              我們希望帶給孩子的不只是課堂上的知識，而是更多親身體驗、探索興趣與認識世界的機會，讓每一次參與，都成為孩子成長路上值得珍藏的經驗。
            </p>
          </div>
        </div>

        {/* 五大特色卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 xl:gap-6 items-stretch">
          {FEATURES.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="bg-white rounded-3xl p-6 xl:p-7 border-2 border-slate-100 hover:border-[#C5A059]/40 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col items-center text-center h-full"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#002B5B]/5 border border-[#C5A059]/25 text-[#002B5B] flex items-center justify-center mb-5 shrink-0">
                <Icon size={28} strokeWidth={1.9} className="text-[#002B5B]" />
              </div>
              <h3 className="text-lg xl:text-xl font-black text-[#002B5B] mb-2.5 tracking-tight">
                {title}
              </h3>
              <p className="text-sm sm:text-[15px] text-slate-600 font-medium leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
