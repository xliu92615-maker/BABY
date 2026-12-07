import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ExternalLink, Sparkles } from 'lucide-react';
import s1 from '../assets/images/s-1.jpg';
import s2 from '../assets/images/s-2.jpg';

interface SecondaryNewsItem {
  mediaName: string;
  title: string;
  url: string;
}

const YAHOO_FEATURED = {
  mediaName: 'Yahoo 奇摩新聞',
  title:
    '德行天下，愛傳千里 江毅澤推動國際教育發展團隊　以教育公益實踐世代傳承，推動愛與善意延續',
  url: 'https://tw.news.yahoo.com/德行天下-愛傳千里-江毅澤推動國際教育發展團隊-以教育公益實踐世代傳承-推動愛與善意延續-051257383.html?guccounter=1',
  coverImage:
    'https://s.yimg.com/lo/mysterio/api/6e4978f782b972aa5a7c38c93e47eda25db694d3d519e25fb5b8ab85eed8b690/lightyear_networkapi/resizefill_w1200%3Bquality_80%3Bformat_jpg/https%3A%2F%2Fmedia.zenfs.com%2Fzh-tw%2Fhoomedia_675%2Fce0808f1b241b10371879ba20fe26542.jpg_up.jpg',
  paragraphs: [
    '由江毅澤推動的「國際教育發展團隊」，以「教育改變人生，國際視野成就未來」為核心理念，積極探索教育資源與家庭長期規劃的整合模式。團隊透過外幣外匯市場的整合型AI數據分析與模擬系統，進行市場數據研究、情境模擬與風險評估，並已有多位參與者完成相關方案。',
    '然而，團隊所規劃的長遠方向，不僅止於方案本身，更希望將資源運用延伸至教育公益領域，預計於2027年推動成立「海外留學基金會」，逐步建立更完善的國際教育支持體系。',
    '江毅澤表示，孩子的教育不應該只看眼前的成績，更應該從長遠角度思考未來十年甚至二十年的發展。從國中畢業後的海外求學選擇、高中階段的學習銜接，到大學、研究所的進修方向，都能依據孩子的興趣、能力及家庭需求，逐步建立適合的教育路線。',
    '此外，2027年預計籌設的海外留學基金會，也將朝向海外教育補助、留學獎助學金及教育資源支持等方向規劃，希望讓更多家庭在面對海外教育費用時，能夠擁有更多選擇與支持。',
  ],
};

const ECONOMIC_DAILY_FEATURED = {
  mediaName: '經濟日報',
  title: '江毅澤執行長推動親子共學、國際教育，陪伴逾600家庭再開放100名額',
  url: 'https://pse.is/9qkfdb',
  paragraphs: [
    '教育不只是孩子的成長，更是整個家庭共同學習與進步的旅程。江毅澤執行長長期關注親子共學與國際教育，希望透過多元教育資源與實際行動，陪伴家長與孩子拓展視野、累積學習經驗，為家庭創造更多成長的可能。',
    '面對全球化與多元文化的發展，國際視野已逐漸成為孩子未來成長的重要能力，執行長持續推動相關教育理念，希望讓更多家庭有機會接觸不同形式的學習資源，讓孩子不只是學習知識，更能在體驗中發現興趣、建立自信，逐步培養面對未來所需要的能力。',
    '執行長推動至今，已陪伴超過600個家庭參與親子共學及多元教育相關活動。每個家庭都有不同的需求與期待，而這些參與經驗，也讓親子教育的推廣有機會持續向更多家庭延伸。',
    '為了讓更多家長與孩子能夠接觸相關資源，江毅澤執行長宣布再次開放100個參與名額，希望將親子共學與國際教育的理念帶給更多家庭，讓不同家庭都能擁有更多學習、探索與成長的機會。',
    '執行長期盼透過持續的努力，讓更多家庭看見教育的不同可能，讓孩子擁有更寬廣的學習舞台，也讓每一份陪伴都能成為孩子成長路上珍貴的養分。',
  ],
};

const SECONDARY_NEWS: SecondaryNewsItem[] = [
  {
    mediaName: 'LIFE 生活網',
    title: '江毅澤國際教育發展團隊以教育公益實踐世代傳承　推動愛與善意延續',
    url: 'https://life.tw/article/江毅澤國際教育發展團隊以教育公益實踐世代傳承-推動愛與善意延-3252252',
  },
  {
    mediaName: '墨新聞 MORE News',
    title: '江毅澤國際教育發展團隊以教育公益實踐世代傳承　推動愛與善意延續',
    url: 'https://more-news.tw/786938/',
  },
  {
    mediaName: '品傳媒',
    title: '江毅澤國際教育發展團隊以教育公益實踐世代傳承　推動愛與善意延續',
    url: 'https://pinnews.com.tw/archives/154265',
  },
];

export default function TeamMediaCoverage() {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  return (
    <section className="mt-16 sm:mt-24 pt-12 sm:pt-16 pb-16 sm:pb-20 bg-gradient-to-b from-[#FAF8F5] via-[#fdfcf9] to-[#FAF8F5] border-t border-slate-100 relative overflow-hidden">
      {/* Decorative subtle dots */}
      <div className="absolute top-8 left-8 w-4 h-4 rounded-full bg-[#C5A059]/20 pointer-events-none hidden sm:block" />
      <div className="absolute top-12 right-12 w-5 h-5 rounded-full bg-[#002B5B]/10 pointer-events-none hidden sm:block" />
      <div className="absolute bottom-8 left-1/4 w-3.5 h-3.5 rounded-full bg-[#C5A059]/20 pointer-events-none hidden sm:block" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* 區塊標題與副標題 */}
        <div className="text-center mb-10 sm:mb-14">
          <div className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-slate-300/40 tracking-widest uppercase select-none pointer-events-none font-serif leading-none mb-1">
            MEDIA COVERAGE
          </div>
          <div className="relative inline-block -mt-3 sm:-mt-6">
            <div className="flex items-center justify-center gap-2.5 sm:gap-3">
              <Sparkles className="text-[#C5A059] shrink-0 w-5 h-5 sm:w-6 sm:h-6" />
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#002B5B] tracking-tight">
                媒體報導
              </h2>
              <Sparkles className="text-[#C5A059] shrink-0 w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>
          <div className="w-16 h-1 bg-[#C5A059] rounded-full mx-auto mt-4 mb-4" />
          <p className="text-base sm:text-lg md:text-xl font-bold text-[#002B5B] max-w-2xl mx-auto leading-relaxed">
            國際教育發展團隊媒體報導與最新消息
          </p>
        </div>

        {/* 第一排：兩張大型精選報導卡片（Yahoo 奇摩新聞｜經濟日報） */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* 第一張：Yahoo 奇摩新聞 */}
          <motion.a
            href={YAHOO_FEATURED.url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="group bg-white rounded-[2rem] p-6 sm:p-8 lg:p-9 shadow-md border-2 border-slate-100 hover:border-[#C5A059]/60 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              {/* 媒體名稱 */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#002B5B] text-white font-bold text-xs sm:text-sm tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-[#C5A059]" />
                  {YAHOO_FEATURED.mediaName}
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#002B5B] tracking-tight leading-tight mb-3">
                {YAHOO_FEATURED.mediaName}
              </h3>

              {/* 新聞原標題 */}
              <h4 className="text-lg sm:text-xl md:text-[22px] font-black text-[#002B5B] leading-snug mb-6 group-hover:text-[#002B5B]/85 transition-colors">
                {YAHOO_FEATURED.title}
              </h4>

              {/* 封面圖片 */}
              {!failedImages['yahoo'] && (
                <div className="rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 mb-6 h-[220px] sm:h-[260px]">
                  <img
                    src={YAHOO_FEATURED.coverImage}
                    alt={YAHOO_FEATURED.title}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed('yahoo')}
                    className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
              )}

              {/* 新聞內文摘錄 */}
              <div className="space-y-3.5 text-slate-600 text-sm sm:text-[15.5px] leading-[1.8] font-normal">
                {YAHOO_FEATURED.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>

            {/* 閱讀完整報導按鈕 */}
            <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#002B5B] group-hover:bg-[#001f42] text-white font-bold text-sm sm:text-base shadow-sm transition-colors">
                <span>閱讀完整報導</span>
                <ExternalLink
                  size={17}
                  className="shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </span>
            </div>
          </motion.a>

          {/* 第二張：經濟日報（保留既有報導內容、圖片與連結） */}
          <motion.a
            href={ECONOMIC_DAILY_FEATURED.url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="group bg-white rounded-[2rem] p-6 sm:p-8 lg:p-9 shadow-md border-2 border-slate-100 hover:border-[#C5A059]/60 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              {/* 媒體名稱 */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF8F5] border border-[#C5A059]/40 text-[#002B5B] font-bold text-xs sm:text-sm tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-[#C5A059]" />
                  {ECONOMIC_DAILY_FEATURED.mediaName}
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#002B5B] tracking-tight leading-tight mb-3">
                {ECONOMIC_DAILY_FEATURED.mediaName}
              </h3>

              {/* 新聞原標題 */}
              <h4 className="text-lg sm:text-xl md:text-[22px] font-black text-[#002B5B] leading-snug mb-6 group-hover:text-[#002B5B]/85 transition-colors">
                {ECONOMIC_DAILY_FEATURED.title}
              </h4>

              {/* 既有新聞報導截圖 s-1、s-2 */}
              <div className="mb-6">
                <div className="grid grid-cols-2 gap-3 h-[220px] sm:h-[260px] rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 p-2.5">
                  <div className="rounded-xl overflow-hidden bg-white border border-slate-100 h-full flex items-center justify-center">
                    <img
                      src={s1}
                      alt="經濟日報新聞報導截圖 第一部分"
                      className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>
                  <div className="rounded-xl overflow-hidden bg-white border border-slate-100 h-full flex items-center justify-center">
                    <img
                      src={s2}
                      alt="經濟日報新聞報導截圖 第二部分"
                      className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#002B5B] text-center tracking-wide mt-2.5">
                  感謝經濟日報獨家報導
                </p>
              </div>

              {/* 既有新聞完整內文 */}
              <div className="space-y-3.5 text-slate-600 text-sm sm:text-[15.5px] leading-[1.8] font-normal">
                {ECONOMIC_DAILY_FEATURED.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>

            {/* 閱讀完整報導按鈕 */}
            <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#002B5B] group-hover:bg-[#001f42] text-white font-bold text-sm sm:text-base shadow-sm transition-colors">
                <span>閱讀完整報導</span>
                <ExternalLink
                  size={17}
                  className="shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                />
              </span>
            </div>
          </motion.a>
        </div>

        {/* 下方分隔與其他媒體報導（LIFE 生活網｜墨新聞 MORE News｜品傳媒） */}
        <div className="mt-10 sm:mt-12">
          <div className="flex items-center gap-4 mb-6 sm:mb-8">
            <div className="h-px flex-1 bg-[#C5A059]/30" />
            <span className="text-sm sm:text-base font-bold text-[#002B5B] tracking-wider">
              其他媒體報導
            </span>
            <div className="h-px flex-1 bg-[#C5A059]/30" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {SECONDARY_NEWS.map((item, idx) => (
              <motion.a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                className="group bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-slate-200/80 hover:border-[#C5A059]/70 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#C5A059] tracking-wide mb-2.5">
                    {item.mediaName}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#002B5B] leading-relaxed group-hover:text-[#002B5B]/85 transition-colors">
                    {item.title}
                  </h3>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center text-sm font-bold text-[#002B5B]">
                  <span className="inline-flex items-center gap-1.5 group-hover:text-[#C5A059] transition-colors">
                    <span>閱讀完整報導</span>
                    <ExternalLink
                      size={15}
                      className="shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    />
                  </span>
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
